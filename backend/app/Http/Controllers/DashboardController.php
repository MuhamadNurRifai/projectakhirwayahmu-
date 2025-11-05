<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Client;
use App\Models\Project;
use App\Models\Task;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

class DashboardController extends Controller
{
    /**
     * Get dashboard statistics
     */
    public function getStatistics(Request $request)
    {
        $user = Auth::user();
        $filter = $request->get('filter', 'all'); // all, day, month, year
        
        // Set date range based on filter
        $now = Carbon::now();
        $startDate = null;
        $endDate = null;
        
        switch ($filter) {
            case 'day':
                $startDate = $now->copy()->startOfDay();
                $endDate = $now->copy()->endOfDay();
                break;
            case 'month':
                $startDate = $now->copy()->startOfMonth();
                $endDate = $now->copy()->endOfMonth();
                break;
            case 'year':
                $startDate = $now->copy()->startOfYear();
                $endDate = $now->copy()->endOfYear();
                break;
        }
        
        // Get total data counts
        $totalData = $this->getTotalData($startDate, $endDate);
        
        // Get task status counts
        $taskStatus = $this->getTaskStatus($startDate, $endDate, $user);
        
        // Get client payment status counts
        $clientStatus = $this->getClientStatus($startDate, $endDate);
        
        return response()->json([
            'total_data' => $totalData,
            'task_status' => $taskStatus,
            'client_status' => $clientStatus,
            'filter' => $filter
        ]);
    }
    
    private function getTotalData($startDate, $endDate)
    {
        $clientsQuery = Client::query();
        $projectsQuery = Project::query();
        $tasksQuery = Task::query();
        
        if ($startDate && $endDate) {
            $clientsQuery->whereBetween('created_at', [$startDate, $endDate]);
            $projectsQuery->whereBetween('created_at', [$startDate, $endDate]);
            $tasksQuery->whereBetween('created_at', [$startDate, $endDate]);
        }
        
        return [
            'clients' => $clientsQuery->count(),
            'projects' => $projectsQuery->count(),
            'tasks' => $tasksQuery->count()
        ];
    }
    
    private function getTaskStatus($startDate, $endDate, $user)
    {
        $tasksQuery = Task::query();
        
        // If not admin or customer_service, only show tasks assigned to user
        if (!in_array($user->role, ['admin', 'customer_service'])) {
            $tasksQuery->where('assigned_to', $user->id);
        }
        
        if ($startDate && $endDate) {
            $tasksQuery->whereBetween('created_at', [$startDate, $endDate]);
        }
        
        $tasks = $tasksQuery->get();
        
        $active = 0;
        $completed = 0;
        $overdue = 0;
        
        $today = Carbon::now();
        
        foreach ($tasks as $task) {
            if ($task->status === 'done') {
                $completed++;
            } elseif (in_array($task->status, ['todo', 'in_progress'])) {
                if ($task->due_date && Carbon::parse($task->due_date)->lt($today)) {
                    $overdue++;
                } else {
                    $active++;
                }
            }
        }
        
        return [
            'active' => $active,
            'completed' => $completed,
            'overdue' => $overdue
        ];
    }
    
    private function getClientStatus($startDate, $endDate)
    {
        $clientsQuery = Client::query();
        
        if ($startDate && $endDate) {
            $clientsQuery->whereBetween('created_at', [$startDate, $endDate]);
        }
        
        $clients = $clientsQuery->get();
        
        $paid = 0;
        $pending = 0;
        $overdue = 0;
        
        $today = Carbon::now();
        
        foreach ($clients as $client) {
            $isPaid = in_array($client->dp, ['paid', 'lunas', 'completed']);
            $deadline = Carbon::parse($client->deadline);
            
            if ($isPaid) {
                $paid++;
            } elseif ($deadline->gte($today)) {
                $pending++;
            } else {
                $overdue++;
            }
        }
        
        return [
            'paid' => $paid,
            'pending' => $pending,
            'overdue' => $overdue
        ];
    }
}
