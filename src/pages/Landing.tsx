import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Header } from "@/components/Header";
import {
  DollarSign,
  Sparkles,
  Zap,
  Shield,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-5" />
        <div className="container mx-auto px-4 py-20 md:py-32 relative">
          <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Technology Buying,{" "}
              <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                Simplified by AI
              </span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Get instant, transparent pricing and AI-powered recommendations
              for your technology needs. No hidden fees, no sales pressure.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <Button
                  size="lg"
                  className="bg-gradient-hero text-lg px-8 shadow-strong hover:shadow-medium transition-all"
                >
                  Get Started Free
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                className="text-lg px-8 border-2"
              >
                See How It Works
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card className="border-none shadow-soft hover:shadow-medium transition-all">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="text-xl font-semibold">Transparent Pricing</h3>
                <p className="text-muted-foreground">
                  See exactly what we pay and what you pay. No hidden fees, no
                  surprises. Just honest, upfront pricing.
                </p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-soft hover:shadow-medium transition-all">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">
                  AI-Powered Recommendations
                </h3>
                <p className="text-muted-foreground">
                  Meet BoBo, your AI advisor. Get personalized technology
                  recommendations based on your specific needs and budget.
                </p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-soft hover:shadow-medium transition-all">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <Zap className="w-6 h-6 text-accent" />
                </div>
                <h3 className="text-xl font-semibold">Instant Quotes</h3>
                <p className="text-muted-foreground">
                  Get accurate quotes in seconds, not days. Compare options and
                  make informed decisions quickly.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center space-y-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                How NXT Works
              </h2>
              <p className="text-xl text-muted-foreground">
                From question to quote in under 2 minutes
              </p>
            </div>

            <div className="grid gap-8 text-left">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white font-bold">
                  1
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">
                    Describe Your Need
                  </h3>
                  <p className="text-muted-foreground">
                    Tell BoBo what technology you need in plain English. "I
                    need to refresh 50 laptops" or "Looking for security
                    software."
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-secondary rounded-full flex items-center justify-center text-white font-bold">
                  2
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">
                    Get AI Recommendations
                  </h3>
                  <p className="text-muted-foreground">
                    BoBo asks clarifying questions and recommends 3 options
                    (Good/Better/Best) with clear reasoning for each.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-accent rounded-full flex items-center justify-center text-white font-bold">
                  3
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">
                    See Transparent Pricing
                  </h3>
                  <p className="text-muted-foreground">
                    View complete cost breakdowns: our distributor cost, our
                    margin, your price, and your savings vs MSRP.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-nxt-emerald rounded-full flex items-center justify-center text-white font-bold">
                  4
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">
                    Make Your Decision
                  </h3>
                  <p className="text-muted-foreground">
                    Save quotes, compare options, and proceed when ready. No
                    sales pressure, just the information you need.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Traditional VAR vs NXT
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <Card className="border-none shadow-soft">
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-xl font-semibold text-muted-foreground">
                    Traditional VAR
                  </h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <span className="text-destructive mt-1">✗</span>
                      <span className="text-muted-foreground">
                        Hidden margins and pricing
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-destructive mt-1">✗</span>
                      <span className="text-muted-foreground">
                        Days or weeks for quotes
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-destructive mt-1">✗</span>
                      <span className="text-muted-foreground">
                        Sales-driven interactions
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-destructive mt-1">✗</span>
                      <span className="text-muted-foreground">
                        Limited product knowledge
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="border-2 border-primary shadow-strong">
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-xl font-semibold text-primary">NXT</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                      <span>Complete pricing transparency</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                      <span>Instant quotes in seconds</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                      <span>Advice-driven by AI</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                      <span>Comprehensive product database</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center space-y-8 bg-gradient-hero rounded-2xl p-12 text-white shadow-strong">
            <Shield className="w-16 h-16 mx-auto opacity-90" />
            <h2 className="text-3xl md:text-4xl font-bold">
              Ready to Buy Technology Smarter?
            </h2>
            <p className="text-lg opacity-90">
              Join businesses who trust NXT for transparent, AI-powered
              technology advisory.
            </p>
            <Link to="/auth">
              <Button
                size="lg"
                variant="secondary"
                className="text-lg px-8 bg-white text-primary hover:bg-white/90"
              >
                Get Started Free
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
            <p>© 2025 NXT. AI-Powered Technology Advisory.</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-foreground transition-colors">
                Privacy
              </a>
              <a href="#" className="hover:text-foreground transition-colors">
                Terms
              </a>
              <a href="#" className="hover:text-foreground transition-colors">
                Contact
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;