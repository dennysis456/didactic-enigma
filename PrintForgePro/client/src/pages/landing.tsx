import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-primary">3D Print Pro</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button onClick={handleLogin} data-testid="button-login">
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
              Professional 3D Printing Services
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
              From rapid prototyping to custom manufacturing, we deliver high-quality 3D prints with precision and speed. Upload your designs and get instant quotes.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={handleLogin} data-testid="button-get-started">
                Get Started
              </Button>
              <Button variant="outline" size="lg" data-testid="button-learn-more">
                Learn More
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 bg-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">Why Choose 3D Print Pro?</h2>
            <p className="text-muted-foreground text-lg">Industry-leading quality and service you can trust</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-clock text-primary text-xl"></i>
                </div>
                <CardTitle>Fast Turnaround</CardTitle>
                <CardDescription>
                  Get your prints delivered in 24-48 hours with our expedited service options.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-award text-primary text-xl"></i>
                </div>
                <CardTitle>Premium Quality</CardTitle>
                <CardDescription>
                  Professional-grade materials and precision manufacturing for superior results.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-dollar-sign text-primary text-xl"></i>
                </div>
                <CardTitle>Competitive Pricing</CardTitle>
                <CardDescription>
                  Transparent pricing with instant quotes and no hidden fees.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>

      {/* Services Section */}
      <div className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">Our 3D Printing Services</h2>
            <p className="text-muted-foreground text-lg">Multiple technologies to meet your specific needs</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-cube text-blue-600 text-2xl"></i>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">FDM Printing</h3>
                  <p className="text-muted-foreground mb-4">
                    High-quality FDM printing with PLA, ABS, PETG, and specialty filaments.
                  </p>
                  <p className="text-primary font-semibold">From $0.10/gram</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-gem text-purple-600 text-2xl"></i>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">SLA Printing</h3>
                  <p className="text-muted-foreground mb-4">
                    Ultra-high resolution resin printing for detailed miniatures and precision parts.
                  </p>
                  <p className="text-primary font-semibold">From $0.25/gram</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-industry text-gray-600 text-2xl"></i>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Metal Printing</h3>
                  <p className="text-muted-foreground mb-4">
                    Industrial-grade metal printing for aerospace and medical applications.
                  </p>
                  <p className="text-primary font-semibold">Quote Required</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-24 bg-primary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-primary-foreground mb-4">
            Ready to Start Your Project?
          </h2>
          <p className="text-primary-foreground/90 text-lg mb-8">
            Join thousands of satisfied customers who trust us with their 3D printing needs.
          </p>
          <Button size="lg" variant="secondary" onClick={handleLogin} data-testid="button-start-project">
            Start Your First Order
          </Button>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-card border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center text-muted-foreground">
            <p>&copy; 2024 3D Print Pro. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
