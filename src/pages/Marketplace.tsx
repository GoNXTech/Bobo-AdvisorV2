import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Laptop, Server, Shield, Cloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Json } from "@/integrations/supabase/types";

interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  description: string | null;
  msrp: number;
  suggested_price: number;
  distributor_cost: number;
  nxt_margin: number;
  sku: string;
  in_stock: boolean | null;
  specifications: Json | null;
  image_url: string | null;
}

const Marketplace = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    checkUser();
    fetchProducts();
  }, []);

  const checkUser = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const fetchProducts = async () => {
    const { data } = await supabase.from("products").select("*").eq("in_stock", true);
    setProducts(data || []);
  };

  const categories = [
    { name: "Laptops", icon: Laptop, value: "Laptops" },
    { name: "Desktops", icon: Server, value: "Desktops" },
    { name: "Security", icon: Shield, value: "Security" },
    { name: "Cloud", icon: Cloud, value: "Cloud" },
  ];

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const calculateSavings = (msrp: number, price: number) => {
    return ((msrp - price) / msrp * 100).toFixed(0);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="space-y-4">
            <h1 className="text-3xl font-bold">Marketplace</h1>
            <p className="text-muted-foreground">
              Browse our catalog of technology products with transparent pricing
            </p>
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Categories */}
          <div className="flex flex-wrap gap-3">
            <Button
              variant={selectedCategory === null ? "default" : "outline"}
              onClick={() => setSelectedCategory(null)}
              size="sm"
            >
              All Products
            </Button>
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <Button
                  key={category.value}
                  variant={selectedCategory === category.value ? "default" : "outline"}
                  onClick={() => setSelectedCategory(category.value)}
                  size="sm"
                  className="gap-2"
                >
                  <Icon className="w-4 h-4" />
                  {category.name}
                </Button>
              );
            })}
          </div>

          {/* Products Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <Card
                key={product.id}
                className="border-none shadow-soft hover:shadow-medium transition-all cursor-pointer group"
              >
                <CardContent className="p-6 space-y-4">
                  <div className="w-full h-48 bg-muted rounded-lg flex items-center justify-center">
                    <Laptop className="w-16 h-16 text-muted-foreground" />
                  </div>

                  <div className="space-y-2">
                    <Badge variant="secondary">{product.category}</Badge>
                    <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                      {product.name}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {product.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-primary">
                        ${product.suggested_price.toFixed(2)}
                      </span>
                      <span className="text-sm text-muted-foreground line-through">
                        ${product.msrp.toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Our Cost:</span>
                        <span className="font-medium">
                          ${product.distributor_cost.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Our Margin:</span>
                        <span className="font-medium">
                          ${product.nxt_margin.toFixed(2)} (
                          {((product.nxt_margin / product.distributor_cost) * 100).toFixed(1)}
                          %)
                        </span>
                      </div>
                      <div className="flex justify-between text-accent">
                        <span className="font-medium">You Save:</span>
                        <span className="font-bold">
                          {calculateSavings(product.msrp, product.suggested_price)}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button className="w-full" variant="outline">
                    View Details
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>No products found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Marketplace;