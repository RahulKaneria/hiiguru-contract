import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Trash2, GripVertical } from "lucide-react";
import { formatCurrency } from "@/lib/formatCurrency";

export interface Stage {
  id: string;
  title: string;
  services: string;
  comments: string;
  timeframe: string;
  cost: number;
}

interface StageCardProps {
  stage: Stage;
  stageNumber: number;
  isEditMode: boolean;
  onUpdate: (id: string, field: keyof Stage, value: string | number) => void;
  onDelete: (id: string) => void;
  canDelete: boolean;
}

export const StageCard = ({ stage, stageNumber, isEditMode, onUpdate, onDelete, canDelete }: StageCardProps) => {
  const defaultTitle = `Stage ${stageNumber}`;
  const hasCustomTitle = stage.title && stage.title !== defaultTitle && !stage.title.startsWith("Stage ");

  return (
    <Card className="p-6 bg-contract-section border-border shadow-sm hover:shadow-md transition-shadow">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            {isEditMode && (
              <GripVertical className="h-5 w-5 text-muted-foreground cursor-move flex-shrink-0" />
            )}
            <div className="flex-1 max-w-md">
              {isEditMode ? (
                <div>
                  <Input
                    value={stage.title}
                    onChange={(e) => onUpdate(stage.id, "title", e.target.value)}
                    className="text-xl font-semibold font-serif"
                    placeholder={defaultTitle}
                  />
                  {!hasCustomTitle && (
                    <p className="text-xs text-muted-foreground mt-1 italic">
                      Please name this stage
                    </p>
                  )}
                </div>
              ) : (
                <h3 className="text-xl font-semibold font-serif text-primary">
                  {stage.title || defaultTitle}
                </h3>
              )}
            </div>
          </div>
          {isEditMode && canDelete && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(stage.id)}
              className="text-destructive hover:text-destructive hover:bg-destructive/10 flex-shrink-0"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium text-primary">Services</Label>
            {isEditMode ? (
              <Textarea
                value={stage.services}
                onChange={(e) => onUpdate(stage.id, "services", e.target.value)}
                className="mt-1 min-h-[100px]"
                placeholder="Describe the services for this stage..."
              />
            ) : (
              <p className="mt-1 text-sm text-muted-foreground whitespace-pre-line">{stage.services}</p>
            )}
          </div>

          <div>
            <Label className="text-sm font-medium text-primary">Comments</Label>
            {isEditMode ? (
              <Textarea
                value={stage.comments}
                onChange={(e) => onUpdate(stage.id, "comments", e.target.value)}
                className="mt-1"
                placeholder="Add any relevant comments..."
              />
            ) : (
              <p className="mt-1 text-sm text-muted-foreground whitespace-pre-line">{stage.comments}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-primary">Timeframe</Label>
              {isEditMode ? (
                <Input
                  value={stage.timeframe}
                  onChange={(e) => onUpdate(stage.id, "timeframe", e.target.value)}
                  className="mt-1"
                  placeholder="e.g., 2-3 weeks"
                />
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">{stage.timeframe}</p>
              )}
            </div>

            <div>
              <Label className="text-sm font-medium text-primary">Total Stage Fee</Label>
              {isEditMode ? (
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-muted-foreground">£</span>
                  <Input
                    type="number"
                    value={stage.cost}
                    onChange={(e) => onUpdate(stage.id, "cost", parseFloat(e.target.value) || 0)}
                    className="flex-1"
                    min="0"
                    step="0.01"
                  />
                </div>
              ) : (
                <p className="mt-1 text-lg font-semibold text-primary">
                  {formatCurrency(stage.cost)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};
