
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, PlusCircle } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid'; // To generate unique IDs for reference data

export type FormFieldConfig = {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  placeholder?: string;
  options?: string[] | { value: string; label: string }[];
};

interface AddReferenceItemDialogProps {
  collectionName: string;
  formFields: FormFieldConfig[];
  validationSchema: z.ZodObject<any, any>;
}

export function AddReferenceItemDialog({ collectionName, formFields, validationSchema }: AddReferenceItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof validationSchema>>({
    resolver: zodResolver(validationSchema),
  });
  
  // Reset form when dialog opens/closes
  useState(() => {
    if (!open) {
      form.reset();
    }
  });

  const onSubmit = async (values: z.infer<typeof validationSchema>) => {
    if (!firestore) return;

    setIsSubmitting(true);
    try {
      const docData: any = { ...values };

      // Add common fields
      const id = uuidv4();
      const idKey = `${collectionName.slice(0, -1)}Id`; // e.g. cityId, skillId
      docData[idKey] = id;
      docData.id = id;
      docData.createdAt = Date.now();
      docData.updatedAt = Date.now();
      
      // For medications, ensure name is set to genericName
      if (collectionName === 'medications' && values.genericName) {
        docData.name = values.genericName;
      }


      await addDoc(collection(firestore, collectionName), docData);

      toast({
        title: 'Success',
        description: 'New item added successfully.',
      });
      form.reset();
      setOpen(false);
    } catch (error) {
      console.error('Error adding document:', error);
      toast({
        title: 'Error',
        description: 'Failed to add new item.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const capitalizedLabel = collectionName.charAt(0).toUpperCase() + collectionName.slice(1, -1);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
            <PlusCircle className="mr-2 h-4 w-4" />
            Add New
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New {capitalizedLabel}</DialogTitle>
          <DialogDescription>
            Fill in the details for the new item. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            {formFields.map((field) => (
              <FormField
                key={field.name}
                control={form.control}
                name={field.name}
                defaultValue=""
                render={({ field: renderField }) => (
                  <FormItem>
                    <FormLabel>{field.label}</FormLabel>
                    <FormControl>
                      {field.type === 'select' ? (
                        <Select onValueChange={renderField.onChange} value={renderField.value}>
                          <SelectTrigger>
                            <SelectValue placeholder={`Select a ${field.label.toLowerCase()}`} />
                          </SelectTrigger>
                          <SelectContent>
                            {field.options?.map((option) =>
                              typeof option === 'string' ? (
                                <SelectItem key={option} value={option}>{option}</SelectItem>
                              ) : (
                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                              )
                            )}
                          </SelectContent>
                        </Select>
                      ) : field.type === 'textarea' ? (
                        <Textarea placeholder={field.placeholder} {...renderField} />
                      ) : (
                        <Input placeholder={field.placeholder} {...renderField} />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
