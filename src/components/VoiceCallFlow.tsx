import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Phone, PhoneOff, Mic, Volume2, PhoneCall, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { useToast } from "@/hooks/use-toast";

interface Contact {
  id: string;
  company_name: string;
  contact_name: string;
  mobile_number?: string;
  work_number?: string;
  notes?: string;
  task_subject?: string;
}

interface VoiceCallFlowProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contacts: Contact[];
  onCallComplete: () => void;
}

type CallStep = 
  | "intro" 
  | "calling" 
  | "in-call" 
  | "ask-work" 
  | "ask-notes" 
  | "dictating-notes" 
  | "sending-notes" 
  | "next-contact";

export const VoiceCallFlow = ({ open, onOpenChange, contacts, onCallComplete }: VoiceCallFlowProps) => {
  const [currentContactIndex, setCurrentContactIndex] = useState(0);
  const [step, setStep] = useState<CallStep>("intro");
  const [currentPhone, setCurrentPhone] = useState<"mobile" | "work" | null>(null);
  const [dictatedNotes, setDictatedNotes] = useState("");
  const { toast } = useToast();
  
  const { speak, cancel: cancelSpeech, isSpeaking } = useSpeechSynthesis();
  const { 
    isListening, 
    transcript, 
    startListening, 
    stopListening,
    isSupported: speechSupported 
  } = useSpeechRecognition();

  const currentContact = contacts[currentContactIndex];

  useEffect(() => {
    if (!speechSupported) {
      toast({
        title: "Voice Recognition Unavailable",
        description: "Your browser doesn't support voice commands. Please use a modern browser.",
        variant: "destructive",
      });
    }
  }, [speechSupported, toast]);

  useEffect(() => {
    if (open && currentContact) {
      setStep("intro");
      setCurrentPhone(null);
      setDictatedNotes("");
      handleIntro();
    }
    
    return () => {
      cancelSpeech();
      stopListening();
    };
  }, [open, currentContactIndex]);

  const handleIntro = useCallback(async () => {
    if (!currentContact) return;
    
    const hasMobile = !!currentContact.mobile_number;
    const hasWork = !!currentContact.work_number;
    const noteOrTask = currentContact.task_subject || currentContact.notes;
    
    let message = `${currentContact.company_name} and ${currentContact.contact_name}. `;
    
    if (hasMobile || hasWork) {
      message += "You have ";
      if (hasMobile) message += "a mobile number ";
      if (hasMobile && hasWork) message += "and ";
      if (hasWork) message += "a work number. ";
    }
    
    if (noteOrTask) {
      message += `Your ${currentContact.task_subject ? "task" : "note"} says: ${noteOrTask}. `;
    }
    
    if (hasMobile) {
      message += "Would you like to call mobile?";
      await speak(message);
      setTimeout(() => startListening(), 500);
    } else if (hasWork) {
      message += "Would you like to call work number?";
      await speak(message);
      setTimeout(() => startListening(), 500);
    } else {
      message += "No phone numbers available for this contact.";
      await speak(message);
      setTimeout(() => moveToNextContact(), 2000);
    }
  }, [currentContact, speak, startListening]);

  const handleCalling = useCallback(async () => {
    const phoneType = currentPhone === "mobile" ? "mobile" : "work";
    const phoneNumber = currentPhone === "mobile" ? currentContact.mobile_number : currentContact.work_number;
    
    await speak(`Calling ${phoneType} number. ${phoneNumber}`);
    
    // Simulate call connection
    setTimeout(() => {
      setStep("in-call");
      speak("Call connected. End the call when you're done.");
    }, 3000);
  }, [currentPhone, currentContact, speak]);

  const handleEndCall = useCallback(async () => {
    await speak("Call ended.");
    
    // Check if there's a work number to call
    if (currentContact.work_number && currentPhone === "mobile") {
      setStep("ask-work");
      setTimeout(async () => {
        await speak("Would you like to call work number?");
        setTimeout(() => startListening(), 500);
      }, 1000);
    } else {
      setStep("ask-notes");
      setTimeout(async () => {
        await speak("Would you like to send yourself notes?");
        setTimeout(() => startListening(), 500);
      }, 1000);
    }
  }, [currentContact, currentPhone, speak, startListening]);

  const handleDictateNotes = useCallback(async () => {
    await speak("Please dictate your notes now.");
    setTimeout(() => {
      startListening();
    }, 1000);
  }, [speak, startListening]);

  const moveToNextContact = useCallback(async () => {
    if (currentContactIndex < contacts.length - 1) {
      setStep("next-contact");
      await speak("Moving to next call.");
      setTimeout(() => {
        setCurrentContactIndex(prev => prev + 1);
        setStep("intro");
      }, 1500);
    } else {
      await speak("All calls complete! Great work.");
      setTimeout(() => {
        onCallComplete();
        onOpenChange(false);
      }, 2000);
    }
  }, [currentContactIndex, contacts.length, speak, onCallComplete, onOpenChange]);

  // Handle voice responses
  useEffect(() => {
    if (!transcript || isListening) return;

    const response = transcript.toLowerCase();
    const isYes = response.includes('yes') || response.includes('yeah') || response.includes('yep');
    const isNo = response.includes('no') || response.includes('nope') || response.includes('nah');

    if (step === "intro") {
      if (isYes && currentContact.mobile_number) {
        setCurrentPhone("mobile");
        setStep("calling");
        handleCalling();
      } else if (isNo) {
        if (currentContact.work_number) {
          setStep("ask-work");
          setTimeout(async () => {
            await speak("Would you like to call work number?");
            setTimeout(() => startListening(), 500);
          }, 500);
        } else {
          moveToNextContact();
        }
      }
    } else if (step === "ask-work") {
      if (isYes) {
        setCurrentPhone("work");
        setStep("calling");
        handleCalling();
      } else {
        setStep("ask-notes");
        setTimeout(async () => {
          await speak("Would you like to send yourself notes?");
          setTimeout(() => startListening(), 500);
        }, 500);
      }
    } else if (step === "ask-notes") {
      if (isYes) {
        setStep("dictating-notes");
        handleDictateNotes();
      } else {
        moveToNextContact();
      }
    } else if (step === "dictating-notes") {
      // Save the dictated notes
      setDictatedNotes(transcript);
      setStep("sending-notes");
      speak(`Your notes: ${transcript}. Sending email.`).then(() => {
        setTimeout(() => moveToNextContact(), 2000);
      });
    }
  }, [transcript, isListening, step, currentContact, speak, startListening, handleCalling, handleDictateNotes, moveToNextContact]);

  if (!currentContact) return null;

  const renderStep = () => {
    switch (step) {
      case "intro":
        return (
          <div className="space-y-4">
            <p className="text-lg">
              <span className="font-bold text-primary">{currentContact.company_name}</span> and{" "}
              <span className="font-bold text-primary">{currentContact.contact_name}</span>
            </p>
            {(currentContact.mobile_number || currentContact.work_number) && (
              <p>
                {currentContact.mobile_number && <Badge variant="secondary" className="mx-1">Mobile</Badge>}
                {currentContact.work_number && <Badge variant="secondary" className="mx-1">Work</Badge>}
              </p>
            )}
            {(currentContact.task_subject || currentContact.notes) && (
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">
                  {currentContact.task_subject ? "Task:" : "Note:"}
                </p>
                <p className="font-medium">{currentContact.task_subject || currentContact.notes}</p>
              </div>
            )}
            {isListening && (
              <div className="flex items-center justify-center gap-2 text-primary">
                <Mic className="w-5 h-5 animate-pulse" />
                <span>Listening for your response...</span>
              </div>
            )}
          </div>
        );
      
      case "calling":
        return (
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center animate-pulse">
                  <PhoneCall className="w-12 h-12 text-white" />
                </div>
                <div className="absolute inset-0 w-24 h-24 bg-primary/20 rounded-full animate-ping" />
              </div>
            </div>
            <p className="text-xl font-semibold">Calling {currentPhone}...</p>
          </div>
        );
      
      case "in-call":
        return (
          <div className="text-center space-y-4">
            <div className="w-24 h-24 mx-auto bg-success rounded-full flex items-center justify-center">
              <Phone className="w-12 h-12 text-white" />
            </div>
            <p className="text-xl font-semibold text-success">Call in progress</p>
            <p className="text-muted-foreground">Speaking with {currentContact.contact_name}</p>
            <Button onClick={handleEndCall} variant="destructive" className="mt-4">
              <PhoneOff className="w-4 h-4 mr-2" />
              End Call
            </Button>
          </div>
        );
      
      case "dictating-notes":
        return (
          <div className="text-center space-y-4">
            <Mic className={`w-16 h-16 mx-auto ${isListening ? 'text-destructive animate-pulse' : 'text-muted-foreground'}`} />
            <p className="text-xl font-semibold">
              {isListening ? "Listening to your notes..." : "Processing..."}
            </p>
            {transcript && (
              <div className="bg-muted/50 p-4 rounded-lg text-left">
                <p className="text-sm">{transcript}</p>
              </div>
            )}
          </div>
        );
      
      case "sending-notes":
      case "next-contact":
        return (
          <div className="text-center space-y-4">
            <Loader2 className="w-16 h-16 mx-auto text-primary animate-spin" />
            <p className="text-xl font-semibold">
              {step === "sending-notes" ? "Sending notes..." : "Moving to next call..."}
            </p>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <div className="space-y-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Volume2 className={`w-6 h-6 mr-2 ${isSpeaking ? 'text-primary animate-pulse' : 'text-muted-foreground'}`} />
              <span className="text-sm text-muted-foreground">Voice Assistant Active</span>
            </div>
            <Badge variant="outline">
              {currentContactIndex + 1} of {contacts.length}
            </Badge>
          </div>

          <div className="min-h-[250px] flex items-center justify-center">
            {renderStep()}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
