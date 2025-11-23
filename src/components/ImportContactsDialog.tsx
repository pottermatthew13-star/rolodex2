import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Contacts } from "@capacitor-community/contacts";
import { Smartphone, Briefcase, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Contact {
  id: string;
  company_name: string;
  contact_name: string;
  mobile_number?: string;
  work_number?: string;
  notes?: string;
  task_subject?: string;
}

interface ImportContactsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (contacts: Omit<Contact, 'id'>[]) => Promise<void>;
}

interface PhoneContact {
  name?: { display?: string; given?: string; family?: string };
  phoneNumbers?: Array<{ number?: string; type?: string }>;
  organizationName?: string;
}

interface SalesforceTask {
  Id: string;
  Subject: string;
  Who?: {
    Name: string;
    Account?: { Name: string };
  };
  WhoId?: string;
}

export const ImportContactsDialog = ({ open, onOpenChange, onImport }: ImportContactsDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [phoneContacts, setPhoneContacts] = useState<PhoneContact[]>([]);
  const [selectedPhoneContacts, setSelectedPhoneContacts] = useState<Set<number>>(new Set());
  const [salesforceTasks, setSalesforceTasks] = useState<SalesforceTask[]>([]);
  const [selectedSalesforceTasks, setSelectedSalesforceTasks] = useState<Set<string>>(new Set());
  const [salesforceUrl, setSalesforceUrl] = useState("");
  const [salesforceToken, setSalesforceToken] = useState("");
  const { toast } = useToast();

  const loadPhoneContacts = async () => {
    setLoading(true);
    try {
      const permission = await Contacts.requestPermissions();
      
      if (permission.contacts === 'granted') {
        const result = await Contacts.getContacts({
          projection: {
            name: true,
            phones: true,
            organization: true,
          }
        });
        
        setPhoneContacts(result.contacts as unknown as PhoneContact[]);
        toast({ title: `Loaded ${result.contacts.length} contacts from your phone` });
      } else {
        toast({
          title: "Permission denied",
          description: "Cannot access contacts without permission",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error loading contacts",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSalesforceTasks = async () => {
    if (!salesforceUrl || !salesforceToken) {
      toast({
        title: "Missing credentials",
        description: "Please enter Salesforce URL and Access Token",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const query = `SELECT Id, Subject, Who.Name, Who.Account.Name FROM Task WHERE Status != 'Completed' AND ActivityDate <= TODAY ORDER BY ActivityDate ASC`;
      const response = await fetch(
        `${salesforceUrl}/services/data/v57.0/query?q=${encodeURIComponent(query)}`,
        {
          headers: {
            'Authorization': `Bearer ${salesforceToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) throw new Error('Failed to fetch Salesforce tasks');

      const data = await response.json();
      setSalesforceTasks(data.records || []);
      toast({ title: `Loaded ${data.records?.length || 0} tasks from Salesforce` });
    } catch (error: any) {
      toast({
        title: "Error loading Salesforce tasks",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImportPhoneContacts = async () => {
    const contactsToImport = Array.from(selectedPhoneContacts).map(index => {
      const contact = phoneContacts[index];
      const mobileNumber = contact.phoneNumbers?.find(p => p.type?.toLowerCase().includes('mobile'))?.number;
      const workNumber = contact.phoneNumbers?.find(p => p.type?.toLowerCase().includes('work'))?.number;
      const displayName = typeof contact.name === 'object' ? contact.name?.display || `${contact.name?.given || ''} ${contact.name?.family || ''}`.trim() : 'Unknown';
      
      return {
        company_name: contact.organizationName || "Unknown Company",
        contact_name: displayName || "Unknown",
        mobile_number: mobileNumber,
        work_number: workNumber,
      };
    });

    setLoading(true);
    try {
      await onImport(contactsToImport);
      toast({ title: `Imported ${contactsToImport.length} contacts successfully!` });
      onOpenChange(false);
      setSelectedPhoneContacts(new Set());
      setPhoneContacts([]);
    } catch (error: any) {
      toast({
        title: "Error importing contacts",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImportSalesforceTasks = async () => {
    const contactsToImport = Array.from(selectedSalesforceTasks).map(taskId => {
      const task = salesforceTasks.find(t => t.Id === taskId);
      return {
        company_name: task?.Who?.Account?.Name || "Unknown Company",
        contact_name: task?.Who?.Name || "Unknown Contact",
        task_subject: task?.Subject,
        salesforce_task_id: task?.Id,
      };
    });

    setLoading(true);
    try {
      await onImport(contactsToImport);
      toast({ title: `Imported ${contactsToImport.length} tasks successfully!` });
      onOpenChange(false);
      setSelectedSalesforceTasks(new Set());
      setSalesforceTasks([]);
    } catch (error: any) {
      toast({
        title: "Error importing tasks",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Contacts</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="phone" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="phone">
              <Smartphone className="w-4 h-4 mr-2" />
              iPhone Contacts
            </TabsTrigger>
            <TabsTrigger value="salesforce">
              <Briefcase className="w-4 h-4 mr-2" />
              Salesforce Tasks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="phone" className="space-y-4">
            {phoneContacts.length === 0 ? (
              <div className="text-center py-8">
                <Button onClick={loadPhoneContacts} disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    "Load iPhone Contacts"
                  )}
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {phoneContacts.map((contact, index) => {
                    const displayName = typeof contact.name === 'object' ? contact.name?.display || `${contact.name?.given || ''} ${contact.name?.family || ''}`.trim() : 'Unknown';
                    return (
                      <div key={index} className="flex items-start space-x-3 p-3 border rounded-lg">
                        <Checkbox
                          checked={selectedPhoneContacts.has(index)}
                          onCheckedChange={(checked) => {
                            const newSelected = new Set(selectedPhoneContacts);
                            if (checked) {
                              newSelected.add(index);
                            } else {
                              newSelected.delete(index);
                            }
                            setSelectedPhoneContacts(newSelected);
                          }}
                        />
                        <div className="flex-1">
                          <p className="font-semibold">{displayName}</p>
                          <p className="text-sm text-muted-foreground">{contact.organizationName}</p>
                          {contact.phoneNumbers?.map((phone, i) => (
                            <p key={i} className="text-sm text-muted-foreground">
                              {phone.type}: {phone.number}
                            </p>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between">
                  <Button variant="outline" onClick={() => setPhoneContacts([])}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleImportPhoneContacts} 
                    disabled={selectedPhoneContacts.size === 0 || loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      `Import ${selectedPhoneContacts.size} Selected`
                    )}
                  </Button>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="salesforce" className="space-y-4">
            {salesforceTasks.length === 0 ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="salesforce-url">Salesforce Instance URL</Label>
                  <Input
                    id="salesforce-url"
                    placeholder="https://yourinstance.salesforce.com"
                    value={salesforceUrl}
                    onChange={(e) => setSalesforceUrl(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salesforce-token">Access Token</Label>
                  <Input
                    id="salesforce-token"
                    type="password"
                    placeholder="Your Salesforce access token"
                    value={salesforceToken}
                    onChange={(e) => setSalesforceToken(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Get your access token from Salesforce Setup → Apps → App Manager
                  </p>
                </div>
                <Button onClick={loadSalesforceTasks} disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    "Load Salesforce Tasks"
                  )}
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {salesforceTasks.map((task) => (
                    <div key={task.Id} className="flex items-start space-x-3 p-3 border rounded-lg">
                      <Checkbox
                        checked={selectedSalesforceTasks.has(task.Id)}
                        onCheckedChange={(checked) => {
                          const newSelected = new Set(selectedSalesforceTasks);
                          if (checked) {
                            newSelected.add(task.Id);
                          } else {
                            newSelected.delete(task.Id);
                          }
                          setSelectedSalesforceTasks(newSelected);
                        }}
                      />
                      <div className="flex-1">
                        <p className="font-semibold">{task.Subject}</p>
                        <p className="text-sm text-muted-foreground">{task.Who?.Name}</p>
                        <p className="text-sm text-muted-foreground">{task.Who?.Account?.Name}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between">
                  <Button variant="outline" onClick={() => setSalesforceTasks([])}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleImportSalesforceTasks} 
                    disabled={selectedSalesforceTasks.size === 0 || loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      `Import ${selectedSalesforceTasks.size} Selected`
                    )}
                  </Button>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
