import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Edit, Send, Plus, Trash2, Save, Link, Eye, CreditCard 
} from "lucide-react";

export interface ActionLogEntry {
  id: string;
  action: string;
  timestamp: Date;
  details?: string;
}

interface ActionLogProps {
  entries: ActionLogEntry[];
}

const getActionIcon = (action: string) => {
  if (action.includes("edit") || action.includes("updated")) return Edit;
  if (action.includes("sent") || action.includes("send")) return Send;
  if (action.includes("added") || action.includes("stage")) return Plus;
  if (action.includes("deleted") || action.includes("removed")) return Trash2;
  if (action.includes("saved")) return Save;
  if (action.includes("link") || action.includes("generated")) return Link;
  if (action.includes("preview")) return Eye;
  if (action.includes("payment") || action.includes("paid")) return CreditCard;
  return Edit;
};

export const ActionLog = ({ entries }: ActionLogProps) => {
  return (
    <Card className="p-4 bg-card border-border">
      <h4 className="text-sm font-semibold text-primary mb-3">Action Log</h4>
      <ScrollArea className="h-48">
        <div className="space-y-2">
          {entries.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No actions recorded yet</p>
          ) : (
            entries.map((entry) => {
              const Icon = getActionIcon(entry.action.toLowerCase());
              return (
                <div key={entry.id} className="flex items-start gap-2 text-xs">
                  <Icon className="h-3 w-3 mt-0.5 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground truncate">{entry.action}</p>
                    {entry.details && (
                      <p className="text-muted-foreground truncate">{entry.details}</p>
                    )}
                    <p className="text-muted-foreground/70">
                      {entry.timestamp.toLocaleTimeString("en-GB", { 
                        hour: "2-digit", 
                        minute: "2-digit" 
                      })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </Card>
  );
};
