import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import FileUpload from "@/components/file-upload";
import CostCalculator from "@/components/cost-calculator";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function NewOrder() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [orderData, setOrderData] = useState({
    technology: 'fdm',
    materialId: '',
    layerHeight: '0.2',
    infillDensity: '20',
    supportMaterial: 'auto',
    quantity: '1',
    specialInstructions: '',
  });

  const [files, setFiles] = useState<File[]>([]);
  const [costEstimate, setCostEstimate] = useState(null);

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

  // Filter materials by selected technology
  const filteredMaterials = materials.filter((material: any) => 
    material.technology === orderData.technology
  );

  // Auto-select first material when technology changes
  useEffect(() => {
    if (filteredMaterials.length > 0 && !orderData.materialId) {
      setOrderData(prev => ({ ...prev, materialId: filteredMaterials[0].id }));
    }
  }, [filteredMaterials, orderData.materialId]);

  const createOrderMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await apiRequest("POST", "/api/orders", formData);
      return response.json();
    },
    onSuccess: (order) => {
      toast({
        title: "Order Created",
        description: `Order ${order.orderNumber} has been created successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      setLocation(`/checkout/${order.id}`);
    },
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
        description: "Failed to create order. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (files.length === 0) {
      toast({
        title: "No Files",
        description: "Please upload at least one 3D file.",
        variant: "destructive",
      });
      return;
    }

    if (!orderData.materialId) {
      toast({
        title: "No Material",
        description: "Please select a material.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    
    // Add order data
    Object.entries(orderData).forEach(([key, value]) => {
      formData.append(key, value);
    });

    // Add files
    files.forEach(file => {
      formData.append('files', file);
    });

    // Add cost estimate if available
    if (costEstimate) {
      formData.append('materialCost', (costEstimate as any).materialCost);
      formData.append('printingFee', (costEstimate as any).printingFee);
      formData.append('processingFee', (costEstimate as any).processingFee);
      formData.append('totalCost', (costEstimate as any).total);
    }

    createOrderMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">Create New Order</h2>
          <p className="text-muted-foreground">Upload your 3D files and configure your printing preferences</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* File Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle>Upload Files</CardTitle>
            </CardHeader>
            <CardContent>
              <FileUpload
                files={files}
                onFilesChange={setFiles}
                accept=".stl,.obj,.3mf,.ply"
                maxSize={50 * 1024 * 1024} // 50MB
                data-testid="file-upload"
              />
            </CardContent>
          </Card>

          {/* Printing Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Printing Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="technology">Printing Technology</Label>
                  <Select
                    value={orderData.technology}
                    onValueChange={(value) => setOrderData(prev => ({ ...prev, technology: value, materialId: '' }))}
                  >
                    <SelectTrigger data-testid="select-technology">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fdm">FDM (Fused Deposition Modeling)</SelectItem>
                      <SelectItem value="sla">SLA (Stereolithography)</SelectItem>
                      <SelectItem value="metal">Metal Printing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="material">Material</Label>
                  <Select
                    value={orderData.materialId}
                    onValueChange={(value) => setOrderData(prev => ({ ...prev, materialId: value }))}
                  >
                    <SelectTrigger data-testid="select-material">
                      <SelectValue placeholder="Select material" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredMaterials.map((material: any) => (
                        <SelectItem key={material.id} value={material.id}>
                          {material.name} - ${parseFloat(material.pricePerGram).toFixed(3)}/g
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="layerHeight">Layer Height</Label>
                  <Select
                    value={orderData.layerHeight}
                    onValueChange={(value) => setOrderData(prev => ({ ...prev, layerHeight: value }))}
                  >
                    <SelectTrigger data-testid="select-layer-height">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0.1">0.1mm (High Quality)</SelectItem>
                      <SelectItem value="0.2">0.2mm (Standard)</SelectItem>
                      <SelectItem value="0.3">0.3mm (Fast)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="infillDensity">Infill Density</Label>
                  <Select
                    value={orderData.infillDensity}
                    onValueChange={(value) => setOrderData(prev => ({ ...prev, infillDensity: value }))}
                  >
                    <SelectTrigger data-testid="select-infill">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10% (Light)</SelectItem>
                      <SelectItem value="20">20% (Standard)</SelectItem>
                      <SelectItem value="50">50% (Strong)</SelectItem>
                      <SelectItem value="100">100% (Solid)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="supportMaterial">Support Material</Label>
                  <Select
                    value={orderData.supportMaterial}
                    onValueChange={(value) => setOrderData(prev => ({ ...prev, supportMaterial: value }))}
                  >
                    <SelectTrigger data-testid="select-support">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Supports</SelectItem>
                      <SelectItem value="auto">Auto-Generate Supports</SelectItem>
                      <SelectItem value="custom">Custom Supports (in file)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    type="number"
                    min="1"
                    value={orderData.quantity}
                    onChange={(e) => setOrderData(prev => ({ ...prev, quantity: e.target.value }))}
                    data-testid="input-quantity"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Special Instructions */}
          <Card>
            <CardHeader>
              <CardTitle>Special Instructions</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={4}
                placeholder="Any special requirements, orientation preferences, or notes for our team..."
                value={orderData.specialInstructions}
                onChange={(e) => setOrderData(prev => ({ ...prev, specialInstructions: e.target.value }))}
                data-testid="textarea-instructions"
              />
            </CardContent>
          </Card>

          {/* Cost Calculator */}
          <CostCalculator
            orderData={orderData}
            onEstimateChange={setCostEstimate}
          />

          {/* Order Actions */}
          <div className="flex items-center justify-between pt-6 border-t border-border">
            <Button type="button" variant="outline" data-testid="button-save-draft">
              Save as Draft
            </Button>
            <div className="flex items-center space-x-4">
              <Button type="button" variant="outline" data-testid="button-detailed-quote">
                Get Detailed Quote
              </Button>
              <Button 
                type="submit" 
                disabled={createOrderMutation.isPending || files.length === 0}
                data-testid="button-submit-order"
              >
                {createOrderMutation.isPending ? "Creating..." : "Submit Order"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
