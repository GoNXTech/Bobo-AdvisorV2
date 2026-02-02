import jsPDF from "jspdf";

interface BusinessCaseForPDF {
  project_name: string;
  total_investment: number;
  annual_savings: number;
  roi_percentage: number;
  payback_period: number | null;
  executive_summary: string | null;
  current_situation: string | null;
  proposed_solution: string | null;
  productivity_improvements: string | null;
  risk_mitigation: string | null;
  competitive_advantage: string | null;
  created_at: string;
}

interface GeneratedContent {
  executiveSummary?: string;
  currentSituation?: string;
  proposedSolution?: string;
  financialAnalysis?: string;
  businessBenefits?: string;
  implementationApproach?: string;
  risksAndMitigation?: string;
  recommendation?: string;
}

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
  }).format(value);
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

export const generateBusinessCasePDF = (
  businessCase: BusinessCaseForPDF,
  generatedContent?: GeneratedContent
): void => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let yPosition = 0;

  // Colors
  const primaryColor: [number, number, number] = [99, 102, 241]; // #6366F1
  const accentColor: [number, number, number] = [16, 185, 129]; // #10B981
  const textColor: [number, number, number] = [55, 65, 81]; // #374151
  const lightGray: [number, number, number] = [156, 163, 175]; // #9CA3AF

  // Helper to add new page if needed
  const checkNewPage = (neededHeight: number = 30) => {
    if (yPosition > pageHeight - neededHeight) {
      doc.addPage();
      yPosition = margin;
    }
  };

  // Add header banner
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 45, "F");

  // Header text
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.setFont("helvetica", "bold");
  doc.text("Business Case", margin, 22);

  doc.setFontSize(14);
  doc.setFont("helvetica", "normal");
  doc.text(businessCase.project_name, margin, 35);

  // Date on right
  doc.setFontSize(10);
  doc.text(formatDate(businessCase.created_at), pageWidth - margin, 35, { align: "right" });

  yPosition = 60;

  // ROI Summary Box
  doc.setFillColor(240, 253, 244); // Light green background
  doc.roundedRect(margin, yPosition, contentWidth, 35, 3, 3, "F");
  doc.setDrawColor(...accentColor);
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, yPosition, contentWidth, 35, 3, 3, "S");

  // ROI metrics in box
  const boxY = yPosition + 10;
  const thirdWidth = contentWidth / 3;

  // ROI
  doc.setFontSize(10);
  doc.setTextColor(...lightGray);
  doc.text("ROI", margin + thirdWidth / 2, boxY, { align: "center" });
  doc.setFontSize(20);
  doc.setTextColor(...accentColor);
  doc.setFont("helvetica", "bold");
  doc.text(`${businessCase.roi_percentage.toFixed(1)}%`, margin + thirdWidth / 2, boxY + 12, { align: "center" });

  // Annual Savings
  doc.setFontSize(10);
  doc.setTextColor(...lightGray);
  doc.setFont("helvetica", "normal");
  doc.text("Annual Savings", margin + thirdWidth * 1.5, boxY, { align: "center" });
  doc.setFontSize(20);
  doc.setTextColor(...primaryColor);
  doc.setFont("helvetica", "bold");
  doc.text(formatCurrency(businessCase.annual_savings), margin + thirdWidth * 1.5, boxY + 12, { align: "center" });

  // Payback
  doc.setFontSize(10);
  doc.setTextColor(...lightGray);
  doc.setFont("helvetica", "normal");
  doc.text("Payback Period", margin + thirdWidth * 2.5, boxY, { align: "center" });
  doc.setFontSize(20);
  doc.setTextColor(139, 92, 246); // Purple
  doc.setFont("helvetica", "bold");
  const paybackText = businessCase.payback_period 
    ? `${businessCase.payback_period.toFixed(1)} mo`
    : "N/A";
  doc.text(paybackText, margin + thirdWidth * 2.5, boxY + 12, { align: "center" });

  yPosition += 50;

  // Section helper
  const addSection = (title: string, content: string | null) => {
    if (!content) return;

    checkNewPage(40);

    // Section title
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...primaryColor);
    doc.text(title, margin, yPosition);
    
    // Underline
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.5);
    doc.line(margin, yPosition + 2, margin + doc.getTextWidth(title), yPosition + 2);

    yPosition += 10;

    // Content
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...textColor);
    
    const lines = doc.splitTextToSize(content, contentWidth);
    
    lines.forEach((line: string) => {
      checkNewPage(10);
      doc.text(line, margin, yPosition);
      yPosition += 6;
    });

    yPosition += 8;
  };

  // Add sections from generated content or fallback to existing fields
  if (generatedContent) {
    addSection("Executive Summary", generatedContent.executiveSummary || businessCase.executive_summary);
    addSection("Current Situation", generatedContent.currentSituation || businessCase.current_situation);
    addSection("Proposed Solution", generatedContent.proposedSolution || businessCase.proposed_solution);
    addSection("Financial Analysis", generatedContent.financialAnalysis);
    addSection("Business Benefits", generatedContent.businessBenefits || businessCase.productivity_improvements);
    addSection("Implementation Approach", generatedContent.implementationApproach);
    addSection("Risks & Mitigation", generatedContent.risksAndMitigation || businessCase.risk_mitigation);
    addSection("Recommendation", generatedContent.recommendation || businessCase.competitive_advantage);
  } else {
    addSection("Executive Summary", businessCase.executive_summary);
    addSection("Current Situation", businessCase.current_situation);
    addSection("Proposed Solution", businessCase.proposed_solution);
    addSection("Productivity Improvements", businessCase.productivity_improvements);
    addSection("Risk Mitigation", businessCase.risk_mitigation);
    addSection("Competitive Advantage", businessCase.competitive_advantage);
  }

  // Add footer to all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    
    // Footer line
    doc.setDrawColor(...lightGray);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    
    // Footer text
    doc.setFontSize(9);
    doc.setTextColor(...lightGray);
    doc.text(
      `Generated by NXT Platform | Page ${i} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: "center" }
    );
  }

  // Save the PDF
  const fileName = `${businessCase.project_name.replace(/[^a-z0-9]/gi, "_")}_BusinessCase.pdf`;
  doc.save(fileName);
};
