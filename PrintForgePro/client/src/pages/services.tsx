import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Services() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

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

  const { data: materials = [] } = useQuery({
    queryKey: ["/api/materials"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
      </div>
    );
  }

  const fdmMaterials = materials.filter((m: any) => m.technology === 'fdm');
  const slaMaterials = materials.filter((m: any) => m.technology === 'sla');
  const metalMaterials = materials.filter((m: any) => m.technology === 'metal');

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">Our 3D Printing Services</h2>
          <p className="text-muted-foreground">Professional 3D printing with high-quality materials and precision manufacturing</p>
        </div>

        {/* Service Categories */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="w-full h-48 bg-muted rounded-lg mb-4 flex items-center justify-center">
                <i className="fas fa-cube text-6xl text-muted-foreground"></i>
              </div>
              <h3 className="text-xl font-semibold text-card-foreground mb-2">FDM Printing</h3>
              <p className="text-muted-foreground mb-4">High-quality FDM printing with PLA, ABS, PETG, and specialty filaments. Perfect for prototypes and functional parts.</p>
              <div className="flex items-center justify-between">
                <span className="text-primary font-semibold">From $0.10/gram</span>
                <Link href="/new-order">
                  <Button data-testid="button-order-fdm">
                    Order Now
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="w-full h-48 bg-muted rounded-lg mb-4 flex items-center justify-center">
                <i className="fas fa-gem text-6xl text-muted-foreground"></i>
              </div>
              <h3 className="text-xl font-semibold text-card-foreground mb-2">SLA Printing</h3>
              <p className="text-muted-foreground mb-4">Ultra-high resolution resin printing for detailed miniatures, jewelry, and precision parts with smooth finish.</p>
              <div className="flex items-center justify-between">
                <span className="text-primary font-semibold">From $0.25/gram</span>
                <Link href="/new-order">
                  <Button data-testid="button-order-sla">
                    Order Now
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="w-full h-48 bg-muted rounded-lg mb-4 flex items-center justify-center">
                <i className="fas fa-industry text-6xl text-muted-foreground"></i>
              </div>
              <h3 className="text-xl font-semibold text-card-foreground mb-2">Metal Printing</h3>
              <p className="text-muted-foreground mb-4">Industrial-grade metal printing with titanium, steel, and aluminum for aerospace and medical applications.</p>
              <div className="flex items-center justify-between">
                <span className="text-primary font-semibold">Quote Required</span>
                <Link href="/new-order">
                  <Button data-testid="button-order-metal">
                    Get Quote
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Material Options */}
        <Card>
          <CardHeader>
            <CardTitle>Available Materials</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {/* FDM Materials */}
              {fdmMaterials.length > 0 && (
                <div>
                  <h4 className="text-lg font-semibold text-card-foreground mb-4">FDM Materials</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {fdmMaterials.map((material: any) => (
                      <div key={material.id} className="p-4 border border-border rounded-lg" data-testid={`material-${material.id}`}>
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                          <h5 className="font-semibold text-card-foreground">{material.name}</h5>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{material.type}</p>
                        <p className="text-sm font-medium text-primary">${parseFloat(material.pricePerGram).toFixed(3)}/gram</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SLA Materials */}
              {slaMaterials.length > 0 && (
                <div>
                  <h4 className="text-lg font-semibold text-card-foreground mb-4">SLA Materials</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {slaMaterials.map((material: any) => (
                      <div key={material.id} className="p-4 border border-border rounded-lg" data-testid={`material-${material.id}`}>
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="w-4 h-4 bg-purple-500 rounded-full"></div>
                          <h5 className="font-semibold text-card-foreground">{material.name}</h5>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{material.type}</p>
                        <p className="text-sm font-medium text-primary">${parseFloat(material.pricePerGram).toFixed(3)}/gram</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Metal Materials */}
              {metalMaterials.length > 0 && (
                <div>
                  <h4 className="text-lg font-semibold text-card-foreground mb-4">Metal Materials</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {metalMaterials.map((material: any) => (
                      <div key={material.id} className="p-4 border border-border rounded-lg" data-testid={`material-${material.id}`}>
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="w-4 h-4 bg-gray-500 rounded-full"></div>
                          <h5 className="font-semibold text-card-foreground">{material.name}</h5>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{material.type}</p>
                        <p className="text-sm font-medium text-primary">Quote Required</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Default materials if none loaded */}
              {materials.length === 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="p-4 border border-border rounded-lg">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                      <h5 className="font-semibold text-card-foreground">PLA</h5>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Biodegradable, easy to print, great for prototypes</p>
                    <p className="text-sm font-medium text-primary">$0.08/gram</p>
                  </div>
                  
                  <div className="p-4 border border-border rounded-lg">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-4 h-4 bg-gray-600 rounded-full"></div>
                      <h5 className="font-semibold text-card-foreground">ABS</h5>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Durable, heat resistant, ideal for functional parts</p>
                    <p className="text-sm font-medium text-primary">$0.12/gram</p>
                  </div>
                  
                  <div className="p-4 border border-border rounded-lg">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                      <h5 className="font-semibold text-card-foreground">PETG</h5>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Chemical resistant, clear finish, food safe</p>
                    <p className="text-sm font-medium text-primary">$0.15/gram</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
