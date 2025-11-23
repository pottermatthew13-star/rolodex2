import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";

interface Contact {
  id?: string;
  company_name: string;
  contact_name: string;
  mobile_number?: string;
  work_number?: string;
  notes?: string;
  task_subject?: string;
}

interface AddContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (contact: Omit<Contact, 'id'>) => Promise<void>;
  editContact?: Contact | null;
}

export const AddContactDialog = ({ open, onOpenChange, onSave, editContact }: AddContactDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<Contact, 'id'>>({
    company_name: editContact?.company_name || "",
    contact_name: editContact?.contact_name || "",
    mobile_number: editContact?.mobile_number || "",
    work_number: editContact?.work_number || "",
    notes: editContact?.notes || "",
    task_subject: editContact?.task_subject || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave(formData);
      onOpenChange(false);
      setFormData({
        company_name: "",
        contact_name: "",
        mobile_number: "",
        work_number: "",
        notes: "",
        task_subject: "",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{editContact ? "Edit Contact" : "Add New Contact"}</DialogTitle>
          <DialogDescription>
            {editContact ? "Update the contact information below." : "Fill in the contact details to add to your call list."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="company">Company Name *</Label>
              <Input
                id="company"
                value={formData.company_name}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                required
                placeholder="Acme Corp"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact">Contact Name *</Label>
              <Input
                id="contact"
                value={formData.contact_name}
                onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                required
                placeholder="John Doe"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile Number</Label>
              <Input
                id="mobile"
                type="tel"
                value={formData.mobile_number}
                onChange={(e) => setFormData({ ...formData, mobile_number: e.target.value })}
                placeholder="+1 (555) 123-4567"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="work">Work Number</Label>
              <Input
                id="work"
                type="tel"
                value={formData.work_number}
                onChange={(e) => setFormData({ ...formData, work_number: e.target.value })}
                placeholder="+1 (555) 987-6543"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="task">Salesforce Task Subject</Label>
            <Input
              id="task"
              value={formData.task_subject}
              onChange={(e) => setFormData({ ...formData, task_subject: e.target.value })}
              placeholder="Follow up on proposal"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add notes about what to discuss during the call..."
              rows={4}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1 bg-gradient-to-r from-primary to-secondary">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editContact ? "Update Contact" : "Add Contact"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
