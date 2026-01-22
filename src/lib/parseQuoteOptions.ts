import { QuoteOption, QuoteSummary } from "@/components/QuoteOptionsView";

/**
 * Enhanced quote parser that extracts ALL product recommendations including:
 * - Multiple laptop/hardware options (Affordable, Standard, Premium tiers)
 * - Endpoint protection recommendations
 * - Each product becomes a separate quote
 */
export function parseQuoteOptions(
  messages: { role: string; content: string }[]
): QuoteSummary | null {
  // Find the last assistant message with pricing info
  const assistantMessages = messages.filter((m) => m.role === "assistant");
  const lastMessage = assistantMessages[assistantMessages.length - 1];

  if (!lastMessage) return null;

  // Check if message contains pricing transparency format
  const hasPricingInfo =
    lastMessage.content.includes("💰 PRICING TRANSPARENCY") ||
    lastMessage.content.includes("Our cost") ||
    lastMessage.content.includes("Our Cost") ||
    (lastMessage.content.includes("Price") && lastMessage.content.includes("MSRP"));

  if (!hasPricingInfo) return null;

  // Find the user's original request
  const userMessages = messages.filter((m) => m.role === "user");
  const userRequest = userMessages.length > 0 ? userMessages[userMessages.length - 1].content : "";

  // Detect primary category from content
  const category = detectCategory(lastMessage.content);

  // Parse ALL recommendations (not limited to 3)
  const recommendations = extractAllRecommendations(lastMessage.content, category);

  if (recommendations.length < 1) return null;

  return {
    userRequest,
    category,
    recommendations,
  };
}

function detectCategory(content: string): string {
  const contentLower = content.toLowerCase();

  if (contentLower.includes("laptop") || contentLower.includes("macbook") || contentLower.includes("thinkpad")) {
    return "Laptops";
  }
  if (contentLower.includes("keyboard") || contentLower.includes("mx keys") || contentLower.includes("ergonomic keyboard")) {
    return "Keyboards";
  }
  if (contentLower.includes("mouse") || contentLower.includes("mice") || contentLower.includes("mx master")) {
    return "Mice";
  }
  if (contentLower.includes("endpoint") || contentLower.includes("crowdstrike") || contentLower.includes("defender") || contentLower.includes("sentinelone")) {
    return "Endpoint Protection";
  }
  if (contentLower.includes("server")) {
    return "Servers";
  }
  if (contentLower.includes("network")) {
    return "Networking";
  }

  return "Technology Products";
}

// Product patterns database
const productPatterns = [
  // Laptops
  { regex: /dell\s+latitude\s+5440/i, name: "Dell Latitude 5440", cost: 1015, price: 1089, msrp: 1299, category: "Laptops", specs: { processor: "Intel Core i5-1345U", ram: "16GB DDR5", storage: "256GB SSD", display: "14\" FHD" } },
  { regex: /hp\s+elitebook\s+840\s*g?10?/i, name: "HP EliteBook 840 G10", cost: 1165, price: 1249, msrp: 1399, category: "Laptops", specs: { processor: "Intel Core i7-1355U", ram: "16GB DDR5", storage: "512GB SSD", display: "14\" FHD" } },
  { regex: /macbook\s+air\s+m3/i, name: "Apple MacBook Air M3", cost: 1315, price: 1399, msrp: 1499, category: "Laptops", specs: { processor: "Apple M3 Chip", ram: "16GB Unified", storage: "256GB SSD", display: "13.6\" Liquid Retina" } },
  { regex: /thinkpad\s+t14|lenovo\s+thinkpad/i, name: "Lenovo ThinkPad T14", cost: 985, price: 1050, msrp: 1249, category: "Laptops", specs: { processor: "AMD Ryzen 5 PRO", ram: "16GB DDR5", storage: "256GB SSD", display: "14\" FHD" } },
  
  // Keyboards
  { regex: /logitech\s+mx\s+keys/i, name: "Logitech MX Keys", cost: 89, price: 99, msrp: 119, category: "Keyboards", specs: { type: "Wireless", backlight: "Yes", connection: "Bluetooth/USB", compatibility: "Multi-OS" } },
  { regex: /microsoft\s+ergonomic\s+keyboard/i, name: "Microsoft Ergonomic Keyboard", cost: 45, price: 52, msrp: 59, category: "Keyboards", specs: { type: "Wired", design: "Split Ergonomic", palm_rest: "Integrated", compatibility: "Windows" } },
  { regex: /kinesis\s+advantage\s*360/i, name: "Kinesis Advantage360", cost: 399, price: 449, msrp: 499, category: "Keyboards", specs: { type: "Wireless", design: "Split Contoured", programmable: "Yes", switches: "Mechanical" } },
  { regex: /dell\s+kb500/i, name: "Dell KB500 Wireless", cost: 28, price: 35, msrp: 44, category: "Keyboards", specs: { type: "Wireless", battery_life: "36 months", connection: "2.4GHz RF", layout: "Full-size" } },
  { regex: /logitech\s+k860/i, name: "Logitech K860 Ergo", cost: 115, price: 129, msrp: 149, category: "Keyboards", specs: { type: "Wireless", design: "Curved Ergonomic", palm_rest: "Included", connection: "Bluetooth/USB" } },
  
  // Mice
  { regex: /mx\s+master\s+3s/i, name: "Logitech MX Master 3S", cost: 85, price: 95, msrp: 109, category: "Mice", specs: { type: "Wireless", dpi: "8000 DPI", buttons: "7 Buttons", multi_device: "3 Devices" } },
  { regex: /surface\s+precision/i, name: "Microsoft Surface Precision", cost: 79, price: 89, msrp: 99, category: "Mice", specs: { type: "Wireless/Wired", buttons: "6 Buttons", connectivity: "Bluetooth/USB", ergonomic: "Right-handed" } },
  { regex: /m720\s+triathlon/i, name: "Logitech M720 Triathlon", cost: 42, price: 49, msrp: 59, category: "Mice", specs: { type: "Wireless", multi_device: "3 Devices", battery: "24 months", connectivity: "Bluetooth/USB" } },
  { regex: /logitech\s+lift/i, name: "Logitech Lift Vertical", cost: 59, price: 69, msrp: 79, category: "Mice", specs: { type: "Wireless", design: "Vertical Ergonomic", angle: "57° Angle", size: "Compact" } },
  { regex: /dell\s+ms5120w/i, name: "Dell MS5120W", cost: 35, price: 42, msrp: 49, category: "Mice", specs: { type: "Wireless", buttons: "7 Buttons", connectivity: "Bluetooth/RF", battery: "36 months" } },
  
  // Endpoint Protection
  { regex: /crowdstrike\s+falcon/i, name: "CrowdStrike Falcon Pro", cost: 8, price: 9.5, msrp: 12, category: "Endpoint Protection", specs: { type: "EDR/XDR", deployment: "Cloud-native", ai_powered: "Yes", response: "Real-time" }, isMonthly: true },
  { regex: /microsoft\s+defender\s+(for\s+business)?/i, name: "Microsoft Defender for Business", cost: 2.5, price: 3, msrp: 3.5, category: "Endpoint Protection", specs: { type: "Endpoint Protection", integration: "M365 Native", deployment: "Easy", management: "Cloud" }, isMonthly: true },
  { regex: /sentinelone/i, name: "SentinelOne Singularity Core", cost: 6, price: 7, msrp: 9, category: "Endpoint Protection", specs: { type: "Autonomous EDR", response: "AI-Automated", rollback: "Yes", deployment: "Hybrid" }, isMonthly: true },
  { regex: /bitdefender\s+gravityzone/i, name: "Bitdefender GravityZone", cost: 3.5, price: 4.25, msrp: 5, category: "Endpoint Protection", specs: { type: "Endpoint Security", management: "Central Console", protection: "Multi-layer", deployment: "Cloud/On-prem" }, isMonthly: true },
  { regex: /sophos\s+intercept/i, name: "Sophos Intercept X", cost: 5, price: 6, msrp: 7.5, category: "Endpoint Protection", specs: { type: "Next-Gen Endpoint", ransomware: "CryptoGuard", management: "Central", deployment: "Cloud" }, isMonthly: true },
];

function extractAllRecommendations(content: string, primaryCategory: string): QuoteOption[] {
  const recommendations: QuoteOption[] = [];
  const foundProducts = new Set<string>(); // Track by name to avoid duplicates

  // Find all matching products in content
  const matchedProducts: Array<{ pattern: typeof productPatterns[0]; index: number }> = [];
  
  productPatterns.forEach((pattern) => {
    const match = content.match(pattern.regex);
    if (match && !foundProducts.has(pattern.name)) {
      foundProducts.add(pattern.name);
      matchedProducts.push({ pattern, index: match.index || 0 });
    }
  });

  // Sort by order of appearance in the message
  matchedProducts.sort((a, b) => a.index - b.index);

  // Separate hardware and endpoint protection products
  const hardwareProducts = matchedProducts.filter(m => m.pattern.category !== "Endpoint Protection");
  const epProducts = matchedProducts.filter(m => m.pattern.category === "Endpoint Protection");

  // Assign tiers to hardware products based on price (sorted)
  const sortedHardware = [...hardwareProducts].sort((a, b) => a.pattern.price - b.pattern.price);
  const tiers: Array<"affordable" | "standard" | "premium"> = ["affordable", "standard", "premium"];
  
  sortedHardware.forEach((match, index) => {
    const pattern = match.pattern;
    const tier = tiers[index] || "premium";
    
    recommendations.push({
      id: `quote-hardware-${index}-${Date.now()}`,
      tier: tier,
      productName: pattern.name,
      description: getProductDescription(pattern.name, pattern.category),
      price: pattern.price,
      ourCost: pattern.cost,
      msrp: pattern.msrp,
      specifications: pattern.specs,
    });
  });

  // Add endpoint protection products with "security" tier marker
  epProducts.forEach((match, index) => {
    const pattern = match.pattern;
    
    recommendations.push({
      id: `quote-ep-${index}-${Date.now()}`,
      tier: "affordable", // EP uses affordable tier visually but we'll mark it differently
      productName: pattern.name,
      description: getProductDescription(pattern.name, pattern.category),
      price: pattern.price,
      ourCost: pattern.cost,
      msrp: pattern.msrp,
      specifications: {
        ...pattern.specs,
        isMonthly: "true",
        category: "Endpoint Protection"
      },
    });
  });

  return recommendations;
}

function getProductDescription(productName: string, category: string): string {
  const descriptions: Record<string, string> = {
    // Laptops
    "Dell Latitude 5440": "Reliable business laptop ideal for general office work with excellent build quality.",
    "HP EliteBook 840 G10": "Premium business ultrabook with superior build quality and enterprise features.",
    "Apple MacBook Air M3": "Best-in-class for creative professionals with all-day battery life.",
    "Lenovo ThinkPad T14": "Legendary keyboard and durability for productivity-focused users.",
    
    // Keyboards
    "Logitech MX Keys": "Premium wireless keyboard with backlit keys and multi-device support.",
    "Microsoft Ergonomic Keyboard": "Budget-friendly split design to reduce wrist strain.",
    "Kinesis Advantage360": "Professional-grade ergonomic keyboard for heavy typists and programmers.",
    "Dell KB500 Wireless": "Simple, reliable wireless keyboard for everyday office use.",
    "Logitech K860 Ergo": "Curved ergonomic design with cushioned palm rest for all-day comfort.",
    
    // Mice
    "Logitech MX Master 3S": "Industry-leading productivity mouse with MagSpeed scroll and multi-device.",
    "Microsoft Surface Precision": "Premium precision mouse optimized for Windows power users.",
    "Logitech M720 Triathlon": "Excellent multi-device value for users switching between computers.",
    "Logitech Lift Vertical": "Ergonomic vertical design reduces wrist strain and RSI risk.",
    "Dell MS5120W": "Reliable wireless mouse with programmable buttons at a great price.",
    
    // Endpoint Protection
    "CrowdStrike Falcon Pro": "Best-in-class EDR with AI-powered threat detection and response.",
    "Microsoft Defender for Business": "Seamless integration for Microsoft 365 environments.",
    "SentinelOne Singularity Core": "Autonomous response with AI-driven threat hunting.",
    "Bitdefender GravityZone": "Strong multi-layer protection at a budget-friendly price point.",
    "Sophos Intercept X": "Excellent ransomware protection with centralized management.",
  };

  return descriptions[productName] || `High-quality ${category.toLowerCase()} solution for your business needs.`;
}

/**
 * Get detection info about product recommendations
 */
export interface ProductDetectionResult {
  hasProducts: boolean;
  optionCount: number;
  hasEndpointProtection: boolean;
  totalQuotes: number;
  hardwareCount: number;
  epCount: number;
}

export function detectProductRecommendationsAdvanced(content: string): ProductDetectionResult {
  const foundProducts = new Set<string>();
  let epCount = 0;
  let hardwareCount = 0;

  productPatterns.forEach((pattern) => {
    if (pattern.regex.test(content) && !foundProducts.has(pattern.name)) {
      foundProducts.add(pattern.name);
      if (pattern.category === "Endpoint Protection") {
        epCount++;
      } else {
        hardwareCount++;
      }
    }
  });

  const totalQuotes = hardwareCount + epCount;

  return {
    hasProducts: totalQuotes > 0,
    optionCount: hardwareCount,
    hasEndpointProtection: epCount > 0,
    totalQuotes,
    hardwareCount,
    epCount
  };
}

/**
 * Check if the conversation has reached a point where quote options should be shown
 */
export function shouldShowQuoteOptions(messages: { role: string; content: string }[]): boolean {
  const summary = parseQuoteOptions(messages);
  return summary !== null && summary.recommendations.length >= 1;
}
