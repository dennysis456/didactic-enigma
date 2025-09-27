import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import OrderStatusBadge from "@/components/order-status-badge";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Home() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["/api/orders"],
    retry: false,
  });

  const { data: analytics } = useQuery({
    queryKey: ["/api/analytics/stats"],
    retry: false,
    meta: {
      onError: (error: Error) => {
        // Don't show error for non-admin users
        if (!isUnauthorizedError(error) && !error.message.includes("Admin access required")) {
          toast({
            title: "Error",
            description: "Failed to load analytics data",
            variant: "destructive",
          });
        }
      }
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
      </div>
    );
  }

  const recentOrders = orders.slice(0, 3);
  const userStats = {
    activeOrders: orders.filter((order: any) => !['completed', 'cancelled', 'rejected'].includes(order.status)).length,
    completedOrders: orders.filter((order: any) => order.status === 'completed').length,
    totalSpent: orders
      .filter((order: any) => order.status === 'completed')
      .reduce((sum: number, order: any) => sum + parseFloat(order.totalCost || '0'), 0),
    filesPrinted: orders.filter((order: any) => order.status === 'completed').reduce((sum: number, order: any) => sum + (order.files?.length || 0), 0),
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, {user?.firstName || 'there'}!
          </h2>
          <p className="text-muted-foreground">Manage your 3D printing projects and track your orders</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Orders</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-active-orders">
                    {userStats.activeOrders}
                  </p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <i className="fas fa-clock text-primary text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Completed Orders</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-completed-orders">
                    {userStats.completedOrders}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <i className="fas fa-check-circle text-green-600 text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Spent</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-total-spent">
                    ${userStats.totalSpent.toFixed(2)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <i className="fas fa-dollar-sign text-blue-600 text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Files Printed</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-files-printed">
                    {userStats.filesPrinted}
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <i className="fas fa-cube text-purple-600 text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Orders and Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Orders */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Orders</CardTitle>
                <Link href="/orders">
                  <Button variant="ghost" size="sm" data-testid="link-view-all-orders">
                    View All
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {ordersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
                </div>
              ) : recentOrders.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">No orders yet</p>
                  <Link href="/new-order">
                    <Button data-testid="button-create-first-order">
                      Create Your First Order
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentOrders.map((order: any) => (
                    <div key={order.id} className="flex items-center justify-between p-3 border border-border rounded-lg" data-testid={`order-item-${order.id}`}>
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                          <i className="fas fa-cube text-muted-foreground"></i>
                        </div>
                        <div>
                          <p className="font-medium text-card-foreground" data-testid={`order-number-${order.id}`}>
                            {order.orderNumber}
                          </p>
                          <p className="text-sm text-muted-foreground" data-testid={`order-date-${order.id}`}>
                            {new Date(order.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <OrderStatusBadge status={order.status} />
                        <p className="text-sm font-medium text-card-foreground mt-1" data-testid={`order-price-${order.id}`}>
                          ${parseFloat(order.totalCost || '0').toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Link href="/new-order">
                  <Button className="w-full justify-start h-auto p-4" variant="ghost" data-testid="button-new-order">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <i className="fas fa-plus text-primary"></i>
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-card-foreground">Start New Order</p>
                        <p className="text-sm text-muted-foreground">Upload files and get instant quotes</p>
                      </div>
                    </div>
                  </Button>
                </Link>
                
                <Button className="w-full justify-start h-auto p-4" variant="ghost" data-testid="button-price-calculator">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <i className="fas fa-calculator text-green-600"></i>
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-card-foreground">Price Calculator</p>
                      <p className="text-sm text-muted-foreground">Estimate costs before ordering</p>
                    </div>
                  </div>
                </Button>
                
                <Link href="/services">
                  <Button className="w-full justify-start h-auto p-4" variant="ghost" data-testid="button-browse-services">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <i className="fas fa-list text-blue-600"></i>
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-card-foreground">Browse Services</p>
                        <p className="text-sm text-muted-foreground">Explore our printing options</p>
                      </div>
                    </div>
                  </Button>
                </Link>
                
                <Button className="w-full justify-start h-auto p-4" variant="ghost" data-testid="button-support">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <i className="fas fa-headset text-purple-600"></i>
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-card-foreground">Support</p>
                      <p className="text-sm text-muted-foreground">Get help with your orders</p>
                    </div>
                  </div>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
