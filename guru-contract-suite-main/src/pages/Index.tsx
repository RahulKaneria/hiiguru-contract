import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ContractHeader } from "@/components/ContractHeader";
import { StageCard, Stage } from "@/components/StageCard";
import { FinancialSummary } from "@/components/FinancialSummary";
import { PaymentTerms, PaymentStructure } from "@/components/PaymentTerms";
import { StatusPanel, ContractStatus } from "@/components/StatusPanel";
import { ActionLogEntry } from "@/components/ActionLog";
import { Edit, Eye, Plus, Send, Save } from "lucide-react";
import { toast } from "sonner";

const Index = () => {
  const [isEditMode, setIsEditMode] = useState(true);
  const [status, setStatus] = useState<ContractStatus>("draft");
  const [contractId, setContractId] = useState<string | null>(null);
  const [paymentPageUrl, setPaymentPageUrl] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [stagePaymentLinks, setStagePaymentLinks] = useState<Array<{ title: string; url: string; isPaid: boolean }>>([]);
  const [lastEdited, setLastEdited] = useState(new Date());
  
  const [actionLog, setActionLog] = useState<ActionLogEntry[]>([
    {
      id: "initial",
      action: "Contract created",
      timestamp: new Date(),
      details: "New proposal started"
    }
  ]);

  const addLogEntry = useCallback((action: string, details?: string) => {
    setActionLog(prev => [{
      id: Date.now().toString(),
      action,
      timestamp: new Date(),
      details
    }, ...prev]);
    setLastEdited(new Date());
  }, []);
  
  const [contractData, setContractData] = useState({
    customerCompany: "",
    customerContact: "",
    customerAddress: "",
    guruCompany: "",
    guruContact: "",
    guruAddress: "",
    date: new Date().toISOString().split("T")[0],
    projectSite: "",
    scopeOfWorks: "",
  });

  // Start with one empty stage
  const [stages, setStages] = useState<Stage[]>([
    {
      id: "1",
      title: "Stage 1",
      services: "",
      comments: "",
      timeframe: "",
      cost: 0,
    },
  ]);

  const [includeVAT, setIncludeVAT] = useState(true);
  const [paymentStructure, setPaymentStructure] = useState<PaymentStructure>("per-stage");
  const [customSplitRatio, setCustomSplitRatio] = useState("50/50");

  const [signatureData, setSignatureData] = useState({
    customer: {
      company: contractData.customerCompany,
      contact: contractData.customerContact,
      signature: "",
      date: "",
    },
    guru: {
      company: contractData.guruCompany,
      contact: contractData.guruContact,
      signature: contractData.guruContact,
      date: new Date().toISOString().split("T")[0],
    },
  });

  const [versions, setVersions] = useState([
    { version: 1, date: new Date(), description: "Initial draft created" },
  ]);

  const updateContractData = (field: string, value: string) => {
    setContractData((prev) => ({ ...prev, [field]: value }));
    addLogEntry(`Updated ${field}`, value.substring(0, 30) + (value.length > 30 ? '...' : ''));
  };

  const updateStage = (id: string, field: keyof Stage, value: string | number) => {
    setStages((prev) =>
      prev.map((stage) => (stage.id === id ? { ...stage, [field]: value } : stage))
    );
    const stage = stages.find(s => s.id === id);
    if (stage) {
      addLogEntry(`Edited stage "${stage.title}"`, `${field}: ${String(value).substring(0, 20)}`);
    }
  };

  const addStage = () => {
    const newStageNumber = stages.length + 1;
    const newStage: Stage = {
      id: Date.now().toString(),
      title: `Stage ${newStageNumber}`,
      services: "",
      comments: "",
      timeframe: "",
      cost: 0,
    };
    setStages((prev) => [...prev, newStage]);
    addLogEntry("Added new stage", `Stage ${newStageNumber}`);
    toast.success("New stage added");
  };

  const deleteStage = (id: string) => {
    const stage = stages.find(s => s.id === id);
    setStages((prev) => prev.filter((stage) => stage.id !== id));
    if (stage) {
      addLogEntry("Deleted stage", stage.title);
    }
    toast.success("Stage removed");
  };

  const subtotal = stages.reduce((sum, stage) => sum + stage.cost, 0);

  const handleAcceptContract = () => {
    if (!signatureData.customer.signature || !signatureData.customer.date) {
      toast.error("Please complete signature fields before accepting");
      return;
    }
    setStatus("approved");
    addLogEntry("Contract approved", "Client accepted proposal");
    toast.success("Contract accepted! Proceeding to payment...");
  };

  const handleSaveProgress = async () => {
    try {
      setIsSaving(true);
      
      if (contractId) {
        // Update existing contract
        const { error: contractError } = await supabase
          .from("contracts")
          .update({
            customer_name: contractData.customerContact,
            customer_company: contractData.customerCompany,
            customer_address: contractData.customerAddress,
            guru_name: contractData.guruContact,
            guru_company: contractData.guruCompany,
            payment_structure: paymentStructure,
            custom_split_ratio: customSplitRatio,
            include_vat: includeVAT,
            subtotal: subtotal,
            last_edited: new Date().toISOString(),
          })
          .eq("id", contractId);

        if (contractError) throw contractError;

        // Delete existing stages and re-insert
        await supabase.from("contract_stages").delete().eq("contract_id", contractId);
        
        const stagesData = stages.map((stage, index) => ({
          contract_id: contractId,
          title: stage.title,
          description: stage.services,
          timeframe: stage.timeframe,
          comments: stage.comments,
          cost: stage.cost,
          order_index: index,
        }));

        const { error: stagesError } = await supabase
          .from("contract_stages")
          .insert(stagesData);

        if (stagesError) throw stagesError;

        // Add version
        setVersions(prev => [{
          version: prev.length + 1,
          date: new Date(),
          description: "Progress saved"
        }, ...prev]);
      } else {
        // Create new contract
        const referenceNumber = `HIIGURU-${Date.now().toString().slice(-8)}`;
        
        const { data: contract, error: contractError } = await supabase
          .from("contracts")
          .insert({
            reference_number: referenceNumber,
            customer_name: contractData.customerContact,
            customer_company: contractData.customerCompany,
            customer_address: contractData.customerAddress,
            guru_name: contractData.guruContact,
            guru_company: contractData.guruCompany,
            status: "draft",
            payment_structure: paymentStructure,
            custom_split_ratio: customSplitRatio,
            include_vat: includeVAT,
            subtotal: subtotal,
          })
          .select()
          .single();

        if (contractError) throw contractError;
        setContractId(contract.id);

        const stagesData = stages.map((stage, index) => ({
          contract_id: contract.id,
          title: stage.title,
          description: stage.services,
          timeframe: stage.timeframe,
          comments: stage.comments,
          cost: stage.cost,
          order_index: index,
        }));

        const { error: stagesError } = await supabase
          .from("contract_stages")
          .insert(stagesData);

        if (stagesError) throw stagesError;
      }

      addLogEntry("Progress saved", "Draft saved to database");
      toast.success("Progress saved!");
    } catch (error) {
      console.error("Error saving progress:", error);
      toast.error("Failed to save progress");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendProposal = async () => {
    // Validation
    if (!contractData.customerContact || !contractData.guruContact) {
      toast.error("Please fill in customer and guru details");
      return;
    }
    if (stages.some(s => s.cost <= 0)) {
      toast.error("All stages must have a cost greater than £0");
      return;
    }

    try {
      setIsSaving(true);
      
      // Save or update contract first
      let currentContractId = contractId;
      const referenceNumber = `HIIGURU-${Date.now().toString().slice(-8)}`;
      
      if (!currentContractId) {
        const { data: contract, error: contractError } = await supabase
          .from("contracts")
          .insert({
            reference_number: referenceNumber,
            customer_name: contractData.customerContact,
            customer_company: contractData.customerCompany,
            customer_address: contractData.customerAddress,
            guru_name: contractData.guruContact,
            guru_company: contractData.guruCompany,
            status: "draft",
            payment_structure: paymentStructure,
            custom_split_ratio: customSplitRatio,
            include_vat: includeVAT,
            subtotal: subtotal,
          })
          .select()
          .single();

        if (contractError) throw contractError;
        currentContractId = contract.id;
        setContractId(contract.id);
      }

      // Delete existing stages and re-insert
      await supabase.from("contract_stages").delete().eq("contract_id", currentContractId);
      
      const stagesData = stages.map((stage, index) => ({
        contract_id: currentContractId,
        title: stage.title,
        description: stage.services,
        timeframe: stage.timeframe,
        comments: stage.comments,
        cost: stage.cost,
        order_index: index,
      }));

      const { error: stagesError } = await supabase
        .from("contract_stages")
        .insert(stagesData);

      if (stagesError) throw stagesError;

      // Generate payment links
      addLogEntry("Generating payment links", "Creating Stripe payment links for all stages");
      
      const { data: paymentData, error: paymentError } = await supabase.functions.invoke(
        "generate-payment-links",
        {
          body: { contractId: currentContractId },
        }
      );

      if (paymentError) throw paymentError;

      // Update contract status to sent
      await supabase
        .from("contracts")
        .update({ status: "sent" })
        .eq("id", currentContractId);

      // Fetch updated stages with payment links
      const { data: updatedStages } = await supabase
        .from("contract_stages")
        .select("*")
        .eq("contract_id", currentContractId)
        .order("order_index", { ascending: true });

      if (updatedStages) {
        setStagePaymentLinks(updatedStages.map(s => ({
          title: s.title,
          url: s.stripe_payment_link_id ? `https://buy.stripe.com/${s.stripe_payment_link_id}` : '',
          isPaid: s.is_paid
        })));
      }

      setPaymentPageUrl(paymentData.paymentPageUrl);
      setStatus("sent");
      setIsEditMode(false);

      // Add version
      setVersions(prev => [{
        version: prev.length + 1,
        date: new Date(),
        description: "Proposal sent to client"
      }, ...prev]);

      addLogEntry("Proposal sent", "Payment links generated and ready to share");
      toast.success("Proposal sent! Payment links generated.", {
        description: "Share the payment page URL with your client",
      });

      // Copy payment URL to clipboard
      if (paymentData.paymentPageUrl) {
        await navigator.clipboard.writeText(paymentData.paymentPageUrl);
        toast.info("Payment page URL copied to clipboard");
      }
    } catch (error) {
      console.error("Error sending proposal:", error);
      toast.error("Failed to send proposal", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = () => {
    setIsEditMode(false);
    addLogEntry("Preview mode", "Viewing contract preview");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-primary">HiiGuru Contract Builder</h1>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => setIsEditMode(!isEditMode)}
                className="gap-2"
              >
                {isEditMode ? (
                  <>
                    <Eye className="h-4 w-4" />
                    Preview
                  </>
                ) : (
                  <>
                    <Edit className="h-4 w-4" />
                    Edit
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contract Content */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-contract-bg rounded-lg shadow-lg p-8 border border-border">
              <ContractHeader
                isEditMode={isEditMode}
                contractData={contractData}
                onUpdate={updateContractData}
              />

              <div className="mt-8 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-serif font-semibold text-primary">Services</h2>
                  {isEditMode && (
                    <Button onClick={addStage} variant="outline" size="sm" className="gap-2">
                      <Plus className="h-4 w-4" />
                      Add Stage
                    </Button>
                  )}
                </div>

                {stages.map((stage, index) => (
                  <StageCard
                    key={stage.id}
                    stage={stage}
                    stageNumber={index + 1}
                    isEditMode={isEditMode}
                    onUpdate={updateStage}
                    onDelete={deleteStage}
                    canDelete={stages.length > 1}
                  />
                ))}

                <FinancialSummary
                  subtotal={subtotal}
                  includeVAT={includeVAT}
                  onVATToggle={(checked) => {
                    setIncludeVAT(checked);
                    addLogEntry("VAT setting changed", checked ? "VAT included" : "VAT excluded");
                  }}
                  isEditMode={isEditMode}
                />

                <PaymentTerms
                  paymentStructure={paymentStructure}
                  customSplitRatio={customSplitRatio}
                  isEditMode={isEditMode}
                  onPaymentStructureChange={(structure) => {
                    setPaymentStructure(structure);
                    addLogEntry("Payment structure changed", structure);
                  }}
                  onCustomSplitChange={(ratio) => {
                    setCustomSplitRatio(ratio);
                    addLogEntry("Custom split ratio changed", ratio);
                  }}
                  stageCount={stages.length}
                />

                {/* Action Buttons */}
                {isEditMode && status === "draft" && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-border">
                    <Button
                      variant="outline"
                      onClick={handlePreview}
                      className="gap-2 flex-1"
                    >
                      <Eye className="h-4 w-4" />
                      Preview
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleSaveProgress}
                      disabled={isSaving}
                      className="gap-2 flex-1"
                    >
                      <Save className="h-4 w-4" />
                      {isSaving ? "Saving..." : "Save Progress"}
                    </Button>
                    <Button
                      onClick={handleSendProposal}
                      disabled={isSaving}
                      className="gap-2 flex-1 bg-primary hover:bg-primary/90"
                    >
                      <Send className="h-4 w-4" />
                      {isSaving ? "Sending..." : "Send Proposal"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Status Panel */}
          <div className="lg:col-span-1">
            <StatusPanel 
              status={status} 
              lastEdited={lastEdited} 
              versions={versions}
              paymentPageUrl={paymentPageUrl}
              actionLog={actionLog}
              stagePaymentLinks={stagePaymentLinks}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
