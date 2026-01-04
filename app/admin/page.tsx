'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
// Badge component removed - using inline styling instead
import { 
  Users, 
  Phone, 
  MessageSquare, 
  CreditCard, 
  Search, 
  Loader2, 
  Eye, 
  Calendar,
  DollarSign,
  UserCheck,
  Shield,
  UserX
} from 'lucide-react'

interface AdminUser {
  id: string
  name: string
  email: string
  created_at: string
  subscription_status: string | null
  subscription_end: string | null
  can_make_calls: boolean | null
  stripe_customer_id: string | null
  agent_count: number
  call_count: number
  contact_count: number
  phone_number_count: number
  total_call_cost: number
}

interface AdminStats {
  total_users: number
  active_subscribers: number
  total_agents: number
  total_calls: number
  total_contacts: number
  total_revenue: number
}

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [authError, setAuthError] = useState('')
  const [cancellingUserId, setCancellingUserId] = useState<string | null>(null)

  // Check for existing admin session on component mount
  useEffect(() => {
    const checkAdminSession = () => {
      const adminSession = localStorage.getItem('admin_session')
      if (adminSession) {
        try {
          const session = JSON.parse(adminSession)
          const now = new Date().getTime()
          const threeDaysInMs = 3 * 24 * 60 * 60 * 1000 // 3 days in milliseconds
          
          if (session.timestamp && (now - session.timestamp) < threeDaysInMs) {
            // Session is still valid
            setCredentials({ username: session.username, password: session.password })
            setIsAuthenticated(true)
            // Load data automatically
            loadAdminData(session.username, session.password)
          } else {
            // Session expired
            localStorage.removeItem('admin_session')
          }
        } catch (error) {
          console.error('Error parsing admin session:', error)
          localStorage.removeItem('admin_session')
        }
      }
    }

    checkAdminSession()
  }, [])

  const loadAdminData = async (username: string, password: string) => {
    try {
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Basic ${btoa(`${username}:${password}`)}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to load admin data')
      }

      const data = await response.json() as { users: AdminUser[], stats: AdminStats }
      setUsers(data.users)
      setStats(data.stats)
      setLoading(false)
    } catch (err) {
      console.error('Error loading admin data:', err)
      setLoading(false)
    }
  }

  const authenticate = async () => {
    try {
      setAuthError('')
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Basic ${btoa(`${credentials.username}:${credentials.password}`)}`
        }
      })

      if (response.status === 401) {
        setAuthError('Invalid username or password')
        return
      }

      if (!response.ok) {
        throw new Error('Authentication failed')
      }

      const data = await response.json() as { users: AdminUser[], stats: AdminStats }
      setUsers(data.users)
      setStats(data.stats)
      setIsAuthenticated(true)
      setLoading(false)

      // Save admin session to localStorage with 3-day expiry
      const adminSession = {
        username: credentials.username,
        password: credentials.password,
        timestamp: new Date().getTime()
      }
      localStorage.setItem('admin_session', JSON.stringify(adminSession))
    } catch (err) {
      setAuthError('Authentication failed')
      console.error('Auth error:', err)
    }
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    authenticate()
  }

  const handleLogout = () => {
    localStorage.removeItem('admin_session')
    setIsAuthenticated(false)
    setCredentials({ username: '', password: '' })
    setUsers([])
    setStats(null)
    setLoading(true)
  }

  const cancelUserSubscription = async (userId: string, userName: string, userEmail: string) => {
    if (!confirm(`Are you sure you want to cancel the subscription for ${userName} (${userEmail})? This action cannot be undone.`)) {
      return
    }

    setCancellingUserId(userId)
    try {
      const response = await fetch('/api/admin/cancel-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${btoa(`${credentials.username}:${credentials.password}`)}`
        },
        body: JSON.stringify({ userId })
      })

      const result = await response.json() as { error?: string; success?: boolean; message?: string }

      if (!response.ok) {
        throw new Error(result.error || 'Failed to cancel subscription')
      }

      // Refresh the data from server to get updated Stripe status
      await loadAdminData(credentials.username, credentials.password)

      alert(`Successfully cancelled subscription for ${userName}`)
    } catch (error) {
      console.error('Error cancelling subscription:', error)
      alert(`Failed to cancel subscription: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setCancellingUserId(null)
    }
  }

  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase()
    return (
      user.name.toLowerCase().includes(searchLower) ||
      user.email.toLowerCase().includes(searchLower) ||
      user.id.toLowerCase().includes(searchLower)
    )
  })

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const getSubscriptionPlan = (status: string | null) => {
    if (!status || status === 'inactive') return <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 border-gray-300 dark:border-gray-600">Free Plan</span>
    
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 border-green-300 dark:border-green-600">Pro Plan</span>
      case 'canceled':
        return <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 border-red-300 dark:border-red-600">Canceled</span>
      case 'past_due':
        return <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 border-yellow-300 dark:border-yellow-600">Past Due</span>
      default:
        return <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-600">{status}</span>
    }
  }

  const formatSubscriptionEnd = (endDate: string | null) => {
    if (!endDate) return 'N/A'
    return new Date(endDate).toLocaleDateString()
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <Card className="w-full max-w-md bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <CardTitle className="text-gray-900 dark:text-white">Admin Panel</CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-400">
              Enter your admin credentials to access the dashboard
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Input
                  type="text"
                  placeholder="Username"
                  value={credentials.username}
                  onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
                  required
                  className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <Input
                  type="password"
                  placeholder="Password"
                  value={credentials.password}
                  onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
                  required
                  className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                />
              </div>
              {authError && (
                <p className="text-sm text-red-600 dark:text-red-400">{authError}</p>
              )}
              <Button type="submit" className="w-full">
                Sign In
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <Loader2 className="w-8 h-8 animate-spin text-gray-600 dark:text-gray-400" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Manage users and monitor platform statistics</p>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="text-gray-600 dark:text-gray-400 border-gray-300 dark:border-gray-600"
          >
            Logout
          </Button>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Users</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_users}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <UserCheck className="w-8 h-8 text-green-600 dark:text-green-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Subscribers</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.active_subscribers}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <MessageSquare className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Agents</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_agents}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Phone className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Calls</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_calls}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Users className="w-8 h-8 text-teal-600 dark:text-teal-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Contacts</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_contacts}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <DollarSign className="w-8 h-8 text-green-600 dark:text-green-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(stats.total_revenue)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
            <Input
              type="text"
              placeholder="Search users by name, email, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        {/* Users Table */}
        <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="text-gray-900 dark:text-white">Users ({filteredUsers.length})</CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-400">
              All registered users and their platform statistics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">User</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Subscription</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Subscription End</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Agents</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Calls</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Contacts</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Phone Numbers</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Total Spent</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Joined</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="py-3 px-4">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{user.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
                          <div className="text-xs text-gray-400 dark:text-gray-500 font-mono">{user.id}</div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col space-y-1">
                          {getSubscriptionPlan(user.subscription_status)}
                          {user.can_make_calls ? (
                            <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-green-50 dark:bg-green-900 text-green-700 dark:text-green-200 border-green-300 dark:border-green-600">
                              Can Call
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-red-50 dark:bg-red-900 text-red-700 dark:text-red-200 border-red-300 dark:border-red-600">
                              No Calls
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {formatSubscriptionEnd(user.subscription_end)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-lg font-semibold text-gray-900 dark:text-white">{user.agent_count}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-lg font-semibold text-gray-900 dark:text-white">{user.call_count}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-lg font-semibold text-gray-900 dark:text-white">{user.contact_count}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-lg font-semibold text-gray-900 dark:text-white">{user.phone_number_count}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-green-600 dark:text-green-400">
                          {formatCurrency(user.total_call_cost)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                        {formatDate(user.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        {(user.subscription_status === 'active' || user.subscription_status === 'trialing') && (
                          <Button
                            onClick={() => cancelUserSubscription(user.id, user.name, user.email)}
                            disabled={cancellingUserId === user.id}
                            variant="destructive"
                            size="sm"
                            className="text-xs"
                          >
                            {cancellingUserId === user.id ? (
                              <>
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                Cancelling...
                              </>
                            ) : (
                              <>
                                <UserX className="w-3 h-3 mr-1" />
                                Cancel Sub
                              </>
                            )}
                          </Button>
                        )}
                        {user.subscription_status === 'canceled' && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">Cancelled</span>
                        )}
                        {(!user.subscription_status || user.subscription_status === 'inactive') && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">No subscription</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredUsers.length === 0 && (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                No users found matching your search.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
