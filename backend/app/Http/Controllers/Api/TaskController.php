<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Support\Facades\Auth;

class TaskController extends Controller
{
    /**
     * List semua task untuk user saat ini dengan pagination
     */
    public function listForCurrentUser(Request $request)
    {
        $user = Auth::user();
        $perPage = $request->get('per_page', 5); // Default 5 items per page
        $page = $request->get('page', 1);
        $search = $request->get('search', '');

        $query = Task::with(['assignee', 'project'])
            ->orderBy('created_at', 'desc'); // Tugas terbaru di atas

        // Jika bukan admin atau CS, hanya tampilkan task milik user
        if ($user->role !== 'admin' && $user->role !== 'customer_service') {
            $query->where('assigned_to', $user->id);
        }

        // Tambahkan search jika ada
        if (!empty($search)) {
            $query->where(function($q) use ($search) {
                $q->where('title', 'LIKE', "%{$search}%")
                  ->orWhere('description', 'LIKE', "%{$search}%")
                  ->orWhere('status', 'LIKE', "%{$search}%")
                  ->orWhere('priority', 'LIKE', "%{$search}%")
                  ->orWhere('paket', 'LIKE', "%{$search}%")
                  ->orWhere('category', 'LIKE', "%{$search}%");
            });
        }

        $tasks = $query->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'data' => $tasks->items(),
            'current_page' => $tasks->currentPage(),
            'last_page' => $tasks->lastPage(),
            'per_page' => $tasks->perPage(),
            'total' => $tasks->total(),
            'from' => $tasks->firstItem(),
            'to' => $tasks->lastItem(),
            'search' => $search, // Return search term untuk frontend
        ]);
    }

    /**
     * Membuat task baru (khusus admin & customer_service)
     */
    public function createByRole(Request $request)
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'customer_service'])) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $data = $request->validate([
            'project_id' => 'required|exists:projects,id',
            'title' => 'required|string|max:255',
            'paket' => 'nullable|string|max:255', // ✅ kolom baru
            'category' => 'nullable|string|max:255', // ✅ kolom kategori
            'assigned_to' => 'nullable|exists:users,id',
            'description' => 'nullable|string',
            'status' => 'in:todo,in_progress,review,done',
            'due_date' => 'nullable|date',
            'priority' => 'in:low,medium,high',
        ]);

        $task = Task::create($data);
        $task->load(['assignee', 'project']);

        return response()->json($task, 201);
    }

    /**
     * Update task berdasarkan role
     */
    public function updateByRole(Request $request, Task $task)
    {
        $user = Auth::user();

        // Debug: Log request data
        \Log::info('Update task request data:', $request->all());

        $data = $request->validate([
            'title' => 'sometimes|string|max:255',
            'paket' => 'sometimes|nullable|string|max:255', // ✅ kolom baru
            'category' => 'sometimes|nullable|string|max:255', // ✅ kolom kategori
            'description' => 'sometimes|nullable|string',
            'status' => 'sometimes|in:todo,in_progress,review,done',
            'assigned_to' => 'sometimes|nullable|exists:users,id',
            'due_date' => 'sometimes|date|nullable',
            'priority' => 'sometimes|in:low,medium,high',
        ]);

        // Jika bukan admin, tapi dia adalah assignee, boleh ubah status dan deskripsi
        if ($user->role !== 'admin' && $user->role !== 'customer_service' && $user->id === $task->assigned_to) {
            // Hapus category dari data jika ada (keamanan tambahan)
            unset($data['category']);
            $allowedFields = array_intersect_key($data, array_flip(['status', 'description']));
            \Log::info('User updating task with allowed fields:', $allowedFields);
            $task->update($allowedFields);
            return response()->json($task);
        }

        // Admin atau CS bisa ubah semua field termasuk category
        if (in_array($user->role, ['admin', 'customer_service'])) {
            \Log::info('Updating task with data:', $data);
            $task->update($data);
            \Log::info('Task updated successfully');
            return response()->json($task);
        }
        
        // Jika user bukan admin/CS dan bukan assignee, hapus category dari data
        unset($data['category']);

        return response()->json(['message' => 'Unauthorized'], 403);
    }

    /**
     * Update status task
     */
    public function updateStatus(Request $request, Task $task)
    {
        $user = Auth::user();

        $data = $request->validate([
            'status' => 'required|in:todo,in_progress,review,done',
        ]);

        if ($user->role === 'admin' || $user->role === 'customer_service' || $user->id === $task->assigned_to) {
            $task->update(['status' => $data['status']]);
            return response()->json($task);
        }

        return response()->json(['message' => 'Unauthorized'], 403);
    }

    /**
     * List semua task dari project tertentu
     */
    public function index(Project $project)
    {
        return $project->tasks()->with('assignee')->get();
    }

    /**
     * Tambah task baru ke project tertentu
     */
    public function store(Request $request, Project $project)
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'paket' => 'nullable|string|max:255', // ✅ kolom baru
            'category' => 'nullable|string|max:255', // ✅ kolom kategori
            'assigned_to' => 'nullable|exists:users,id',
            'description' => 'nullable|string',
            'status' => 'in:todo,in_progress,review,done',
            'due_date' => 'nullable|date',
            'priority' => 'in:low,medium,high',
        ]);

        $task = $project->tasks()->create($data);
        return response()->json($task);
    }

    /**
     * Menampilkan detail satu task
     */
    public function show(Task $task)
    {
        return $task->load('project', 'assignee');
    }

    /**
     * Update task (langsung tanpa role, misal via API umum)
     */
    public function update(Request $request, Task $task)
    {
        $data = $request->validate([
            'title' => 'sometimes|string|max:255',
            'paket' => 'nullable|string|max:255',
            'category' => 'nullable|string|max:255', // ✅ kolom kategori
            'description' => 'nullable|string',
            'status' => 'sometimes|in:todo,in_progress,review,done',
            'assigned_to' => 'nullable|exists:users,id',
            'due_date' => 'nullable|date',
            'priority' => 'in:low,medium,high',
        ]);

        $task->update($data);
        return response()->json($task);
    }

    /**
     * Hapus task dengan role-based access
     */
    public function destroyByRole(Task $task)
    {
        $user = Auth::user();

        // Hanya admin atau customer_service yang bisa hapus task
        if (!in_array($user->role, ['admin', 'customer_service'])) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $taskTitle = $task->title;
        $task->delete();
        
        return response()->json([
            'message' => 'Task deleted successfully',
            'task_title' => $taskTitle
        ]);
    }

    /**
     * Hapus task (method lama untuk compatibility)
     */
    public function destroy(Task $task)
    {
        $task->delete();
        return response()->json(['message' => 'Deleted']);
    }
}
