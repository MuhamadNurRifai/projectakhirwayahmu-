import { useEffect, useState, useCallback } from 'react';
import axios from '@/services/axios';
import { useNavigate } from 'react-router-dom';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

const UserList = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [profilePhotos, setProfilePhotos] = useState<Record<number, string>>({});
  const navigate = useNavigate();

  // Helper function to get profile photo from localStorage
  const getProfilePhoto = (userId: number): string | null => {
    const storageKey = `profile_photo_${userId}`;
    return localStorage.getItem(storageKey);
  };

  // Load all profile photos
  const loadProfilePhotos = useCallback(() => {
    const photos: Record<number, string> = {};
    users.forEach((user) => {
      const photo = getProfilePhoto(user.id);
      if (photo) {
        photos[user.id] = photo;
      }
    });
    setProfilePhotos(photos);
  }, [users]);

  // Listen for profile photo updates
  useEffect(() => {
    const handleProfilePhotoUpdate = () => {
      loadProfilePhotos();
    };

    window.addEventListener('profilePhotoUpdated', handleProfilePhotoUpdate);
    
    // Listen for storage changes (cross-tab updates)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('profile_photo_')) {
        handleProfilePhotoUpdate();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('profilePhotoUpdated', handleProfilePhotoUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [loadProfilePhotos]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axios.get('/admin/users');
      setUsers(res.data);
    } catch (err: any) {
      setError('Gagal memuat data user');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (id: number) => {
    if (!confirm('Yakin hapus user ini?')) return;
    try {
      await axios.delete(`/admin/users/${id}`);
      fetchUsers();
    } catch (err: any) {
      alert('Gagal menghapus user');
      console.error('Error deleting user:', err);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Load profile photos when users change
  useEffect(() => {
    if (users.length > 0) {
      loadProfilePhotos();
    }
  }, [users]);

  const filteredUsers = Array.isArray(users) ? users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = !roleFilter || user.role === roleFilter;
    return matchesSearch && matchesRole;
  }) : [];

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'designer': return 'bg-purple-100 text-purple-800';
      case 'copywriter': return 'bg-green-100 text-green-800';
      case 'web_designer': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Admin';
      case 'designer': return 'Designer';
      case 'copywriter': return 'Copywriter';
      case 'web_designer': return 'Web Designer';
      default: return role;
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-gray-600">Memuat data user...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
        <button
          onClick={fetchUsers}
          className="mt-4 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 active:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 active:text-white hover:text-white transition-colors duration-200"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="p-2 sm:p-4 lg:p-6">
      <div className="bg-white rounded-lg shadow-md">
        <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
            <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">Manajemen User</h1>
            <button
              onClick={() => navigate('/users/create')}
              className="bg-blue-600 text-white px-3 sm:px-4 py-2 rounded-md hover:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 active:text-white hover:text-white transition-colors duration-200 text-sm sm:text-base flex items-center justify-center space-x-1 sm:space-x-2"
            >
              <span>+</span>
              <span>Tambah User</span>
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-4 lg:p-6">
          {/* Search and Filter */}
          <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Cari berdasarkan nama atau email..."
                className="w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 placeholder-gray-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="sm:w-48">
              <select
                className="w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">Semua Role</option>
                <option value="admin">Admin</option>
                <option value="designer">Designer</option>
                <option value="copywriter">Copywriter</option>
                <option value="web_designer">Web Designer</option>
              </select>
            </div>
          </div>

          {/* Users Table */}
          <div className="overflow-x-auto -mx-2 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                      Role
                    </th>
                    <th className="px-3 sm:px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                      Tanggal Dibuat
                    </th>
                    <th className="px-3 sm:px-4 lg:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 sm:px-6 py-8 sm:py-12 text-center text-gray-500">
                        <div className="flex flex-col items-center space-y-2">
                          <p className="text-sm sm:text-base">{searchTerm || roleFilter ? 'Tidak ada user yang sesuai dengan filter' : 'Belum ada user'}</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => {
                      const profilePhoto = profilePhotos[user.id] || getProfilePhoto(user.id);
                      return (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
                            <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
                              <div className="flex-shrink-0">
                                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden border-2 border-gray-200 flex items-center justify-center bg-gray-100">
                                  {profilePhoto ? (
                                    <img 
                                      src={profilePhoto} 
                                      alt={user.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                      </svg>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs sm:text-sm font-medium text-gray-900 truncate">{user.name}</div>
                                <div className="text-xs sm:text-sm text-gray-500 truncate">{user.email}</div>
                                <div className="sm:hidden mt-1">
                                  <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${getRoleBadgeColor(user.role)}`}>
                                    {getRoleLabel(user.role)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                        <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap hidden sm:table-cell">
                          <span className={`inline-flex px-2 sm:px-3 py-1 text-xs font-semibold rounded-full ${getRoleBadgeColor(user.role)}`}>
                            {getRoleLabel(user.role)}
                          </span>
                        </td>
                        <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-gray-500 hidden md:table-cell">
                          {new Date(user.created_at).toLocaleDateString('id-ID')}
                        </td>
                        <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-right text-xs sm:text-sm font-medium">
                          <div className="flex justify-end space-x-1 sm:space-x-2">
                            <button
                              onClick={() => navigate(`/users/${user.id}/edit`)}
                              className="text-blue-600 hover:text-blue-900 active:text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-1.5 sm:px-2 py-1 transition-colors duration-200 text-xs sm:text-sm"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteUser(user.id)}
                              className="text-red-600 hover:text-red-900 active:text-red-800 focus:outline-none focus:ring-2 focus:ring-red-500 rounded px-1.5 sm:px-2 py-1 transition-colors duration-200 text-xs sm:text-sm"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary */}
          <div className="mt-4 text-xs sm:text-sm text-gray-500 text-center sm:text-left">
            Menampilkan {filteredUsers.length} dari {Array.isArray(users) ? users.length : 0} user
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserList;
