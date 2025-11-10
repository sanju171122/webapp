
'use client';

import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Trash2 } from 'lucide-react';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, doc, deleteDoc } from 'firebase/firestore';
import type { City, Institute, InterventionType, Skill, Medication } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { AddReferenceItemDialog, FormFieldConfig } from '@/components/admin/add-reference-item-dialog';
import * as z from 'zod';

interface ColumnDef<T> {
    key: string;
    header: string;
    render: (item: T) => React.ReactNode;
}

function ReferenceTable<T extends { id: string, name?: string }>({ 
  collectionName, 
  columns,
  formFields,
  validationSchema
}: { 
  collectionName: string, 
  columns: ColumnDef<T>[],
  formFields: FormFieldConfig[],
  validationSchema: z.ZodObject<any, any>
}) {
  const { user } = useUser();
  const firestore = useFirestore();
  const isAdmin = user?.role === 'Administrator';
  const { toast } = useToast();

  const { data, isLoading } = useCollection<T>(() => {
    if (!firestore || !isAdmin) return null;
    return collection(firestore, collectionName);
  }, [firestore, isAdmin, collectionName]);

  const handleDelete = async (id: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, collectionName, id));
      toast({
        title: 'Success',
        description: 'Item deleted successfully.',
      });
    } catch (error) {
      console.error("Error deleting document: ", error);
      toast({
        title: 'Error',
        description: 'Failed to delete item. It might be in use by another record.',
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <AddReferenceItemDialog 
            collectionName={collectionName} 
            formFields={formFields}
            validationSchema={validationSchema}
        />
      </div>
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map(col => <TableHead key={col.key}>{col.header}</TableHead>)}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.map((item) => (
                  <TableRow key={item.id}>
                      {columns.map(col => <TableCell key={col.key}>{col.render(item)}</TableCell>)}
                      <TableCell className="text-right">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the item.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(item.id)} className="bg-destructive hover:bg-destructive/90">
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}


export default function ReferenceDataPage() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      setIsAdmin(user.role === 'Administrator');
    }
  }, [user]);

  const { data: cities, isLoading: citiesLoading } = useCollection<City>(() => firestore ? collection(firestore, 'cities') : null, [firestore]);

  const isLoading = userLoading || citiesLoading;

  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
  }

  if (!isAdmin) {
      return (
          <>
              <PageHeader title="Access Denied" description="You do not have permission to view this page." />
              <Card>
                  <CardContent className="pt-6">
                      <p>Please contact your system administrator if you believe this is an error.</p>
                  </CardContent>
              </Card>
          </>
      )
  }

  const cityColumns: ColumnDef<City>[] = [
    { key: 'name', header: 'Name', render: (item) => item.name },
    { key: 'country', header: 'Country', render: (item) => item.country },
  ];
  const cityFormFields: FormFieldConfig[] = [
    { name: 'name', label: 'City Name', type: 'text', placeholder: 'e.g., New York' },
    { name: 'country', label: 'Country', type: 'text', placeholder: 'e.g., USA' },
  ];
  const citySchema = z.object({
    name: z.string().min(1, 'City name is required'),
    country: z.string().min(1, 'Country is required'),
  });

  const instituteColumns: ColumnDef<Institute>[] = [
    { key: 'name', header: 'Name', render: (item) => item.name },
    { key: 'type', header: 'Type', render: (item) => item.type },
    { key: 'cityId', header: 'City', render: (item) => cities?.find(c => c.id === item.cityId)?.name || item.cityId },
  ];
  const instituteFormFields: FormFieldConfig[] = [
    { name: 'name', label: 'Institute Name', type: 'text', placeholder: 'e.g., General Hospital' },
    { name: 'type', label: 'Type', type: 'select', options: ['Tertiary Hospital', 'Secondary Hospital', 'Community Pharmacy'] },
    { name: 'cityId', label: 'City', type: 'select', options: cities?.map(c => ({ value: c.id, label: c.name })) || [] },
  ];
  const instituteSchema = z.object({
    name: z.string().min(1, 'Institute name is required'),
    type: z.string().min(1, 'Type is required'),
    cityId: z.string().min(1, 'City is required'),
  });
  
  const interventionTypeColumns: ColumnDef<InterventionType>[] = [
    { key: 'name', header: 'Name', render: (item) => item.name },
    { key: 'category', header: 'Category', render: (item) => item.category || 'N/A' },
    { key: 'description', header: 'Description', render: (item) => item.description || 'N/A' },
  ];
  const interventionTypeFormFields: FormFieldConfig[] = [
    { name: 'name', label: 'Name', type: 'text', placeholder: 'e.g., Dosage Adjustment' },
    { name: 'category', label: 'Category', type: 'text', placeholder: 'e.g., Clinical' },
    { name: 'description', label: 'Description', type: 'textarea' },
  ];
  const interventionTypeSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    category: z.string().optional(),
    description: z.string().optional(),
  });


  const skillColumns: ColumnDef<Skill>[] = [
    { key: 'name', header: 'Name', render: (item) => item.name },
  ];
  const skillFormFields: FormFieldConfig[] = [
    { name: 'name', label: 'Skill Name', type: 'text', placeholder: 'e.g., Patient Counseling' },
  ];
  const skillSchema = z.object({
    name: z.string().min(1, 'Skill name is required'),
  });

  const medicationColumns: ColumnDef<Medication>[] = [
    { key: 'genericName', header: 'Generic Name', render: (item) => item.genericName },
    { key: 'brandName', header: 'Brand Name', render: (item) => item.brandName || 'N/A' },
    { key: 'form', header: 'Form', render: (item) => item.form || 'N/A' },
    { key: 'strength', header: 'Strength', render: (item) => item.strength || 'N/A' },
  ];
  const medicationFormFields: FormFieldConfig[] = [
    { name: 'genericName', label: 'Generic Name', type: 'text', placeholder: 'e.g., Atorvastatin' },
    { name: 'brandName', label: 'Brand Name (optional)', type: 'text', placeholder: 'e.g., Lipitor' },
    { name: 'form', label: 'Form (optional)', type: 'text', placeholder: 'e.g., Tablet' },
    { name: 'strength', label: 'Strength (optional)', type: 'text', placeholder: 'e.g., 20mg' },
  ];
  const medicationSchema = z.object({
    genericName: z.string().min(1, 'Generic name is required'),
    brandName: z.string().optional(),
    form: z.string().optional(),
    strength: z.string().optional(),
  });


  return (
    <>
      <PageHeader title="Reference Data" description="Manage system-wide reference data for consistent reporting." />
      <Tabs defaultValue="cities">
        <TabsList className="grid w-full grid-cols-5 mb-4">
          <TabsTrigger value="cities">Cities</TabsTrigger>
          <TabsTrigger value="institutes">Institutes</TabsTrigger>
          <TabsTrigger value="intervention_types">Intervention Types</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="medications">Medications</TabsTrigger>
        </TabsList>
        <TabsContent value="cities">
          <ReferenceTable<City> 
            collectionName="cities" 
            columns={cityColumns}
            formFields={cityFormFields}
            validationSchema={citySchema}
          />
        </TabsContent>
        <TabsContent value="institutes">
          <ReferenceTable<Institute> 
            collectionName="institutes" 
            columns={instituteColumns}
            formFields={instituteFormFields}
            validationSchema={instituteSchema}
          />
        </TabsContent>
        <TabsContent value="intervention_types">
          <ReferenceTable<InterventionType> 
            collectionName="intervention_types" 
            columns={interventionTypeColumns}
            formFields={interventionTypeFormFields}
            validationSchema={interventionTypeSchema}
          />
        </TabsContent>
        <TabsContent value="skills">
          <ReferenceTable<Skill> 
            collectionName="skills" 
            columns={skillColumns}
            formFields={skillFormFields}
            validationSchema={skillSchema}
          />
        </TabsContent>
        <TabsContent value="medications">
           <ReferenceTable<Medication> 
            collectionName="medications" 
            columns={medicationColumns}
            formFields={medicationFormFields}
            validationSchema={medicationSchema}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
