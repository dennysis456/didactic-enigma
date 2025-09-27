import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function CustomerManagement() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["/api/analytics/top-customers"],
    retry: false,
    meta: {
      onError: (error: Error) => {
        if (isUnauthorizedError(error)) {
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
        toast({
          title: "Error",
          description: "Failed to load customer data",
          variant: "destructive",
        });
      }
    }
  });

  // Filter customers based on search query
  const filteredCustomers = customers.filter((customer: any) => {
    const searchMatch = searchQuery === "" || 
      customer.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.lastName?.toLowerCase().includes(searchQuery.toLowerCase());
    return searchMatch;
  });

  const selectCustomer = (customer: any) => {
    setSelectedCustomer(customer);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <Card data-testid="customer-management">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Customer Management</CardTitle>
          <Button data-testid="button-export-customers">
            Export Customer Data
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Customer List */}
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <Input
                    type="search"
                    placeholder="Search customers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-testid="input-search-customers"
                  />
                </div>
                
                <div className="divide-y divide-border" data-testid="customer-list">
                  {filteredCustomers.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No customers found</p>
                    </div>
                  ) : (
                    filteredCustomers.map((customer: any) => (
                      <div
                        key={customer.id}
                        className="p-4 hover:bg-muted cursor-pointer"
                        onClick={() => selectCustomer(customer)}
                        data-testid={`customer-item-${customer.id}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-medium">
                              {customer.firstName?.charAt(0) || customer.email?.charAt(0) || 'U'}
                            </div>
                            <div>
                              <div className="font-medium text-card-foreground" data-testid={`customer-name-${customer.id}`}>
                                {customer.firstName && customer.lastName 
                                  ? `${customer.firstName} ${customer.lastName}`
                                  : customer.email || 'Unknown'}
                              </div>
                              <div className="text-sm text-muted-foreground" data-testid={`customer-email-${customer.id}`}>
                                {customer.email}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium text-card-foreground" data-testid={`customer-orders-${customer.id}`}>
                              {customer.totalOrders || 0} orders
                            </div>
                            <div className="text-sm text-muted-foreground" data-testid={`customer-spent-${customer.id}`}>
                              ${parseFloat(customer.totalSpent || '0').toFixed(2)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Customer Details */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Customer Details</CardTitle>
              </CardHeader>
              <CardContent>
                {selectedCustomer ? (
                  <div className="space-y-4" data-testid="customer-details">
                    <div className="text-center pb-4 border-b border-border">
                      <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-2xl font-bold mx-auto mb-2">
                        {selectedCustomer.firstName?.charAt(0) || selectedCustomer.email?.charAt(0) || 'U'}
                      </div>
                      <h5 className="font-semibold text-card-foreground" data-testid="selected-customer-name">
                        {selectedCustomer.firstName && selectedCustomer.lastName 
                          ? `${selectedCustomer.firstName} ${selectedCustomer.lastName}`
                          : selectedCustomer.email || 'Unknown'}
                      </h5>
                      <p className="text-sm text-muted-foreground" data-testid="selected-customer-email">
                        {selectedCustomer.email}
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-card-foreground mb-1">Member Since</label>
                      <p className="text-sm text-muted-foreground" data-testid="selected-customer-member-since">
                        {selectedCustomer.createdAt ? new Date(selectedCustomer.createdAt).toLocaleDateString() : 'Unknown'}
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-card-foreground mb-1">Total Orders</label>
                      <p className="text-sm text-muted-foreground" data-testid="selected-customer-total-orders">
                        {selectedCustomer.totalOrders || 0}
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-card-foreground mb-1">Total Spent</label>
                      <p className="text-sm text-muted-foreground" data-testid="selected-customer-total-spent">
                        ${parseFloat(selectedCustomer.totalSpent || '0').toFixed(2)}
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-card-foreground mb-1">Average Order Value</label>
                      <p className="text-sm text-muted-foreground" data-testid="selected-customer-avg-order">
                        ${selectedCustomer.totalOrders > 0 
                          ? (parseFloat(selectedCustomer.totalSpent || '0') / selectedCustomer.totalOrders).toFixed(2)
                          : '0.00'}
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-card-foreground mb-1">Status</label>
                      <Badge variant="outline" data-testid="selected-customer-status">
                        Active
                      </Badge>
                    </div>
                    
                    <div className="mt-6 space-y-2">
                      <Button className="w-full" data-testid="button-view-customer-orders">
                        View Order History
                      </Button>
                      <Button variant="outline" className="w-full" data-testid="button-message-customer">
                        Send Message
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8" data-testid="no-customer-selected">
                    <p className="text-muted-foreground">Select a customer to view details</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
