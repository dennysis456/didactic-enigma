import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";

interface CostCalculatorProps {
  orderData: {
    technology: string;
    materialId: string;
    layerHeight: string;
    infillDensity: string;
    quantity: string;
  };
  onEstimateChange?: (estimate: any) => void;
}

export default function CostCalculator({ orderData, onEstimateChange }: CostCalculatorProps) {
  const [estimate, setEstimate] = useState<any>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Get cost estimate when order data changes
  useEffect(() => {
    if (orderData.materialId && orderData.quantity) {
      setIsCalculating(true);
      
      // Debounce the API call
      const timeoutId = setTimeout(async () => {
        try {
          const response = await apiRequest("POST", "/api/estimate-cost", {
            materialId: orderData.materialId,
            quantity: parseInt(orderData.quantity) || 1,
            layerHeight: parseFloat(orderData.layerHeight) || 0.2,
            infillDensity: parseInt(orderData.infillDensity) || 20,
          });
          
          const estimateData = await response.json();
          setEstimate(estimateData);
          onEstimateChange?.(estimateData);
        } catch (error) {
          console.error("Failed to calculate cost:", error);
          setEstimate(null);
          onEstimateChange?.(null);
        } finally {
          setIsCalculating(false);
        }
      }, 500);

      return () => clearTimeout(timeoutId);
    } else {
      setEstimate(null);
      onEstimateChange?.(null);
      setIsCalculating(false);
    }
  }, [orderData.materialId, orderData.quantity, orderData.layerHeight, orderData.infillDensity, onEstimateChange]);

  return (
    <Card data-testid="cost-calculator">
      <CardHeader>
        <CardTitle>Price Estimate</CardTitle>
      </CardHeader>
      <CardContent>
        {isCalculating ? (
          <div className="space-y-3" data-testid="calculating-skeleton">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-16" />
            </div>
            <hr className="border-border" />
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
        ) : estimate ? (
          <div className="space-y-3" data-testid="cost-breakdown">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Material Cost:</span>
              <span className="font-medium text-card-foreground" data-testid="material-cost">
                ${estimate.materialCost}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Printing Fee:</span>
              <span className="font-medium text-card-foreground" data-testid="printing-fee">
                ${estimate.printingFee}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Processing & QC:</span>
              <span className="font-medium text-card-foreground" data-testid="processing-fee">
                ${estimate.processingFee}
              </span>
            </div>
            <hr className="border-border" />
            <div className="flex items-center justify-between text-lg">
              <span className="font-semibold text-card-foreground">Total Estimate:</span>
              <span className="font-bold text-primary" data-testid="total-estimate">
                ${estimate.total}
              </span>
            </div>
          </div>
        ) : (
          <div className="text-center py-4" data-testid="no-estimate">
            <p className="text-muted-foreground">
              Select material and quantity to see price estimate
            </p>
          </div>
        )}
        
        {estimate && (
          <div className="mt-4 p-3 bg-accent rounded-lg" data-testid="estimate-disclaimer">
            <p className="text-sm text-accent-foreground">
              <i className="fas fa-info-circle mr-2"></i>
              Final price may vary based on actual file complexity and print time. You'll receive a detailed quote before we start printing.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
