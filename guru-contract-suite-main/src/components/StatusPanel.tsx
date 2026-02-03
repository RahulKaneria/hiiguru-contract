import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, FileText, CheckCircle2, CreditCard, Copy, ExternalLink } from "lucide-react";
import { ActionLog, ActionLogEntry } from "./ActionLog";
import { toast } from "sonner";

export type ContractStatus = "draft" | "sent" | "approved" | "paid" | "partially_paid" | "fully_paid";

interface StatusPanelProps {
  status: ContractStatus;
  lastEdited: Date;
  versions: Array<{ version: number; date: Date; description: string }>;
  paymentPageUrl?: string;
  actionLog?: ActionLogEntry[];
  stagePaymentLinks?: Array<{ title: string; url: string; isPaid: boolean }>;
}

export const StatusPanel = ({ 
  status, 
  lastEdited, 
  versions, 
  paymentPageUrl,
  actionLog = [],
  stagePaymentLinks = []
}: StatusPanelProps) => {
  const getStatusConfig = (status: ContractStatus) => {
    switch (status) {
      case "draft":
        return {
          label: "Draft",
          icon: FileText,
          color: "bg-status-draft text-white",
        };
      case "sent":
        return {
          label: "Sent",
          icon: Clock,
          color: "bg-status-sent text-white",
        };
      case "approved":
        return {
          label: "Approved",
          icon: CheckCircle2,
          color: "bg-status-approved text-white",
        };
      case "partially_paid":
        return {
          label: "Partially Paid",
          icon: CreditCard,
          color: "bg-accent text-white",
        };
      case "fully_paid":
        return {
          label: "Fully Paid",
          icon: CreditCard,
          color: "bg-status-paid text-white",
        };
      case "paid":
        return {
          label: "Paid",
          icon: CreditCard,
          color: "bg-status-paid text-white",
        };
    }
  };

  const config = getStatusConfig(status);
  const StatusIcon = config.icon;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  return (
    <div className="space-y-4 sticky top-6">
      <Card className="p-6 space-y-6 bg-card border-border">
        <div>
          <h3 className="text-lg font-semibold text-primary mb-3">Contract Status</h3>
          <Badge className={`${config.color} text-base px-4 py-2`}>
            <StatusIcon className="mr-2 h-4 w-4" />
            {config.label}
          </Badge>
        </div>

        <div className="pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground mb-1">Last Edited</p>
          <p className="text-sm font-medium">
            {lastEdited.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} at{" "}
            {lastEdited.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>

        {/* Payment Links Section - Show after sending */}
        {status !== "draft" && stagePaymentLinks.length > 0 && (
          <div className="pt-4 border-t border-border">
            <h4 className="text-sm font-semibold text-primary mb-3">Payment Links</h4>
            <div className="space-y-2">
              {stagePaymentLinks.map((link, index) => (
                <div 
                  key={index} 
                  className={`p-3 rounded-lg border ${link.isPaid ? 'bg-success/10 border-success/30' : 'bg-muted/50 border-border'}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium truncate">{link.title}</span>
                    {link.isPaid && (
                      <Badge variant="outline" className="text-success border-success text-xs">Paid</Badge>
                    )}
                  </div>
                  {!link.isPaid && link.url && (
                    <div className="flex items-center gap-1 mt-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-7 text-xs flex-1"
                        onClick={() => copyToClipboard(link.url)}
                      >
                        <Copy className="h-3 w-3 mr-1" />
                        Copy
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-7 text-xs"
                        onClick={() => window.open(link.url, '_blank')}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {paymentPageUrl && (
          <div className="pt-4 border-t border-border">
            <h4 className="text-sm font-semibold text-primary mb-3">Client Payment Page</h4>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={paymentPageUrl}
                readOnly
                className="flex-1 px-3 py-2 text-xs bg-muted rounded border border-border"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(paymentPageUrl)}
              >
                Copy
              </Button>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-border">
          <h4 className="text-sm font-semibold text-primary mb-3">Version History</h4>
          <div className="space-y-3">
            {versions.map((version) => (
              <div key={version.version} className="text-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium">Version {version.version}</span>
                  <span className="text-xs text-muted-foreground">
                    {version.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{version.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-border">
          <h4 className="text-sm font-semibold text-primary mb-3">Progress</h4>
          <div className="space-y-2">
            {["draft", "sent", "approved", "paid"].map((s, index) => {
              const isComplete = ["draft", "sent", "approved", "paid"].indexOf(status) >= index;
              return (
                <div key={s} className="flex items-center gap-3">
                  <div
                    className={`h-2 w-2 rounded-full ${
                      isComplete ? "bg-success" : "bg-muted"
                    }`}
                  />
                  <span className={`text-sm capitalize ${isComplete ? "text-foreground" : "text-muted-foreground"}`}>
                    {s}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Action Log */}
      <ActionLog entries={actionLog} />
    </div>
  );
};
