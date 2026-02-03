import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import logo from "@/assets/hiiguru-logo.png";

interface ContractHeaderProps {
  isEditMode: boolean;
  contractData: {
    customerCompany: string;
    customerContact: string;
    customerAddress: string;
    guruCompany: string;
    guruContact: string;
    guruAddress: string;
    date: string;
    projectSite: string;
    scopeOfWorks: string;
  };
  onUpdate: (field: string, value: string) => void;
}

export const ContractHeader = ({ isEditMode, contractData, onUpdate }: ContractHeaderProps) => {
  return (
    <div className="space-y-8 animate-in">
      <div className="flex items-center justify-between border-b border-border pb-6">
        <img src={logo} alt="HiiGuru" className="h-16" />
        <h1 className="text-3xl font-serif font-bold text-primary">Fee Proposal</h1>
      </div>

      <div className="grid grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-primary mb-4">Client</h2>
          {isEditMode ? (
            <>
              <div>
                <Label htmlFor="customerCompany">Company Name (if applicable)</Label>
                <Input
                  id="customerCompany"
                  value={contractData.customerCompany}
                  onChange={(e) => onUpdate("customerCompany", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="customerContact">Contact Legal Name</Label>
                <Input
                  id="customerContact"
                  value={contractData.customerContact}
                  onChange={(e) => onUpdate("customerContact", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="customerAddress">Registered Address</Label>
                <Textarea
                  id="customerAddress"
                  value={contractData.customerAddress}
                  onChange={(e) => onUpdate("customerAddress", e.target.value)}
                  className="mt-1"
                  rows={3}
                />
              </div>
            </>
          ) : (
            <div className="space-y-2 text-sm">
              <p className="font-medium">{contractData.customerCompany}</p>
              <p>{contractData.customerContact}</p>
              <p className="whitespace-pre-line text-muted-foreground">{contractData.customerAddress}</p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-primary mb-4">Service Provider</h2>
          {isEditMode ? (
            <>
              <div>
                <Label htmlFor="guruCompany">Company Name (if applicable)</Label>
                <Input
                  id="guruCompany"
                  value={contractData.guruCompany}
                  onChange={(e) => onUpdate("guruCompany", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="guruContact">Contact Legal Name</Label>
                <Input
                  id="guruContact"
                  value={contractData.guruContact}
                  onChange={(e) => onUpdate("guruContact", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="guruAddress">Registered Address</Label>
                <Textarea
                  id="guruAddress"
                  value={contractData.guruAddress}
                  onChange={(e) => onUpdate("guruAddress", e.target.value)}
                  className="mt-1"
                  rows={3}
                />
              </div>
            </>
          ) : (
            <div className="space-y-2 text-sm">
              <p className="font-medium">{contractData.guruCompany}</p>
              <p>{contractData.guruContact}</p>
              <p className="whitespace-pre-line text-muted-foreground">{contractData.guruAddress}</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8">
        <div>
          {isEditMode ? (
            <div>
              <Label htmlFor="date">Prepared on</Label>
              <Input
                id="date"
                type="date"
                value={contractData.date}
                onChange={(e) => onUpdate("date", e.target.value)}
                className="mt-1"
              />
            </div>
          ) : (
            <p className="text-sm">
              <span className="font-medium">Prepared on:</span>{" "}
              <span className="text-muted-foreground">{new Date(contractData.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>
            </p>
          )}
        </div>
        <div>
          {isEditMode ? (
            <div>
              <Label htmlFor="projectSite">Project Site Address</Label>
              <Input
                id="projectSite"
                value={contractData.projectSite}
                onChange={(e) => onUpdate("projectSite", e.target.value)}
                className="mt-1"
              />
            </div>
          ) : (
            <p className="text-sm">
              <span className="font-medium">Project Site Address:</span>{" "}
              <span className="text-muted-foreground">{contractData.projectSite}</span>
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xl font-serif font-semibold text-primary">Scope of Works</h2>
        {isEditMode ? (
          <Textarea
            value={contractData.scopeOfWorks}
            onChange={(e) => onUpdate("scopeOfWorks", e.target.value)}
            className="min-h-[120px]"
            placeholder="Describe the overall scope of works..."
          />
        ) : (
          <p className="text-muted-foreground whitespace-pre-line leading-relaxed">{contractData.scopeOfWorks}</p>
        )}
      </div>
    </div>
  );
};
