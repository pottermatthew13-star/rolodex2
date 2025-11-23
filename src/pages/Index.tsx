import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Auth } from "@/components/Auth";
import { ContactCard } from "@/components/ContactCard";
import { AddContactDialog } from "@/components/AddContactDialog";
import { ImportContactsDialog } from "@/components/ImportContactsDialog";
import { VoiceCallFlow } from "@/components/VoiceCallFlow";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Plus, Phone, LogOut, Loader2, Play, Download } from "lucide-react";

interface Contact {
  id: string;
  company_name: string;
  contact_name: string;
  mobile_number?: string;
  work_number?: string;
  notes?: string;
  task_subject?: string;
}

const Index = () => {
  const [user, setUser] = useState<any>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [voiceFlowOpen, setVoiceFlowOpen] = useState(false);
  const [editContact, setEditContact] = useState<Contact | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      loadContacts();
    }
  }, [user]);

  const loadContacts = async () => {
    const { data, error } = await supabase
      .from("contacts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({
        title: "Error loading contacts",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setContacts(data || []);
    }
  };

  const handleSaveContact = async (contactData: Omit<Contact, 'id'>) => {
    if (editContact) {
      const { error } = await supabase
        .from("contacts")
        .update(contactData)
        .eq("id", editContact.id);

      if (error) {
        toast({
          title: "Error updating contact",
          description: error.message,
          variant: "destructive",
        });
        throw error;
      } else {
        toast({ title: "Contact updated successfully!" });
        loadContacts();
        setEditContact(null);
      }
    } else {
      const { error } = await supabase.from("contacts").insert([
        {
          ...contactData,
          user_id: user.id,
        },
      ]);

      if (error) {
        toast({
          title: "Error adding contact",
          description: error.message,
          variant: "destructive",
        });
        throw error;
      } else {
        toast({ title: "Contact added successfully!" });
        loadContacts();
      }
    }
  };

  const handleImportContacts = async (importedContacts: Omit<Contact, 'id'>[]) => {
    const contactsWithUserId = importedContacts.map(contact => ({
      ...contact,
      user_id: user.id,
    }));

    const { error } = await supabase.from("contacts").insert(contactsWithUserId);

    if (error) {
      toast({
        title: "Error importing contacts",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    } else {
      loadContacts();
    }
  };

  const handleDeleteContact = async (id: string) => {
    const { error } = await supabase.from("contacts").delete().eq("id", id);

    if (error) {
      toast({
        title: "Error deleting contact",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({ title: "Contact deleted successfully!" });
      loadContacts();
    }
  };

  const handleEditContact = (contact: Contact) => {
    setEditContact(contact);
    setAddDialogOpen(true);
  };

  const handleStartCallList = () => {
    if (contacts.length === 0) {
      toast({
        title: "No contacts",
        description: "Add contacts to your call list first.",
        variant: "destructive",
      });
      return;
    }
    setVoiceFlowOpen(true);
  };

  const handleCallComplete = () => {
    toast({
      title: "All calls complete!",
      description: "Great work on your call list.",
    });
    loadContacts();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast({ title: "Signed out successfully" });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
                <Phone className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Rolodex Caller
                </h1>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <Button onClick={handleSignOut} variant="outline">
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">Call List</h2>
            <p className="text-muted-foreground">
              {contacts.length} {contacts.length === 1 ? "contact" : "contacts"} in your list
            </p>
          </div>
          <div className="flex gap-3">
            {contacts.length > 0 && (
              <Button 
                onClick={handleStartCallList}
                size="lg"
                className="bg-gradient-to-r from-success to-primary hover:opacity-90 shadow-lg"
              >
                <Play className="w-5 h-5 mr-2" />
                Start Call List
              </Button>
            )}
            <Button 
              onClick={() => setImportDialogOpen(true)}
              variant="outline"
            >
              <Download className="w-4 h-4 mr-2" />
              Import Contacts
            </Button>
            <Button 
              onClick={() => {
                setEditContact(null);
                setAddDialogOpen(true);
              }}
              variant="outline"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Contact
            </Button>
          </div>
        </div>

        {contacts.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 bg-muted rounded-full flex items-center justify-center">
              <Phone className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">No contacts yet</h3>
            <p className="text-muted-foreground mb-6">
              Add your first contact to start making calls
            </p>
            <Button 
              onClick={() => setAddDialogOpen(true)}
              className="bg-gradient-to-r from-primary to-secondary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Contact
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {contacts.map((contact) => (
              <ContactCard
                key={contact.id}
                contact={contact}
                onDelete={handleDeleteContact}
                onEdit={handleEditContact}
              />
            ))}
          </div>
        )}
      </main>

      <AddContactDialog
        open={addDialogOpen}
        onOpenChange={(open) => {
          setAddDialogOpen(open);
          if (!open) setEditContact(null);
        }}
        onSave={handleSaveContact}
        editContact={editContact}
      />

      <ImportContactsDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImport={handleImportContacts}
      />

      <VoiceCallFlow
        open={voiceFlowOpen}
        onOpenChange={setVoiceFlowOpen}
        contacts={contacts}
        onCallComplete={handleCallComplete}
      />
    </div>
  );
};

export default Index;
