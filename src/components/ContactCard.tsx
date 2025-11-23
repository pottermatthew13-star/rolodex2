import { Phone, Briefcase, StickyNote, Trash2, Edit } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Contact {
  id: string;
  company_name: string;
  contact_name: string;
  mobile_number?: string;
  work_number?: string;
  notes?: string;
  task_subject?: string;
}

interface ContactCardProps {
  contact: Contact;
  onDelete: (id: string) => void;
  onEdit: (contact: Contact) => void;
}

export const ContactCard = ({ contact, onDelete, onEdit }: ContactCardProps) => {
  return (
    <Card className="group hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/50">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Briefcase className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-lg text-foreground">{contact.company_name}</h3>
            </div>
            <p className="text-muted-foreground font-medium">{contact.contact_name}</p>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(contact)}
              className="opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Edit className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(contact.id)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          {contact.mobile_number && (
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4 text-success" />
              <span className="text-muted-foreground">Mobile:</span>
              <span className="font-mono">{contact.mobile_number}</span>
            </div>
          )}
          {contact.work_number && (
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4 text-primary" />
              <span className="text-muted-foreground">Work:</span>
              <span className="font-mono">{contact.work_number}</span>
            </div>
          )}
        </div>

        {contact.task_subject && (
          <Badge variant="secondary" className="mb-3">
            Task: {contact.task_subject}
          </Badge>
        )}

        {contact.notes && (
          <div className="flex gap-2 p-3 bg-muted/50 rounded-lg">
            <StickyNote className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
            <p className="text-sm text-muted-foreground">{contact.notes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
