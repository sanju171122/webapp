
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { addDoc, collection } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import type { InterventionType, Skill, Medication } from '@/lib/types';

const interventionSchema = z.object({
  typeId: z.string().min(1, 'Intervention type is required'),
  problem: z.string().min(10, 'Problem description must be at least 10 characters'),
  medicationIds: z.array(z.string()).optional(),
  patientInfo: z.string().optional(),
  skills: z.array(z.string()).min(1, 'At least one skill must be selected'),
  outcome: z.enum(['Accepted', 'Not Accepted', 'Pending'], {
    required_error: 'You need to select an outcome.',
  }),
  risk: z.enum(['Low', 'Moderate', 'High', 'Extreme'], {
    required_error: 'You need to select a risk level.',
  }),
});

export default function NewInterventionPage() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const { data: interventionTypes, isLoading: typesLoading } = useCollection<InterventionType>(
    () => (firestore ? collection(firestore, 'intervention_types') : null),
    [firestore]
  );
  const { data: skills, isLoading: skillsLoading } = useCollection<Skill>(
    () => (firestore ? collection(firestore, 'skills') : null),
    [firestore]
  );
  const { data: medications, isLoading: medicationsLoading } = useCollection<Medication>(
    () => (firestore ? collection(firestore, 'medications') : null),
    [firestore]
  );

  const defaultValues = useMemo(() => {
    const favTypeId = searchParams.get('typeId');
    const favRisk = searchParams.get('risk');
    const favSkills = searchParams.get('skills')?.split(',');

    return {
      typeId: favTypeId || '',
      problem: '',
      medicationIds: [],
      patientInfo: '',
      skills: favSkills || [],
      outcome: 'Accepted' as const,
      risk: (favRisk as any) || ('Low' as const),
    };
  }, [searchParams]);

  const form = useForm<z.infer<typeof interventionSchema>>({
    resolver: zodResolver(interventionSchema),
    defaultValues: defaultValues,
  });

  useEffect(() => {
    form.reset(defaultValues);
  }, [defaultValues, form]);


  const onSubmit = async (values: z.infer<typeof interventionSchema>) => {
    if (!user || !firestore) {
      toast({
        title: 'Error',
        description: 'You must be logged in to create an intervention.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await addDoc(collection(firestore, 'interventions'), {
        ...values,
        userId: user.uid,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      toast({
        title: 'Intervention Logged',
        description: 'Your intervention has been successfully saved.',
      });
      router.push(user.role === 'Administrator' ? '/admin/my-interventions' : '/pharmacist/interventions');
    } catch (error) {
      console.error('Error logging intervention:', error);
      toast({
        title: 'Save Failed',
        description: 'An error occurred while saving. Please try again.',
        variant: 'destructive',
      });
    }
  };
  
  const isLoading = userLoading || typesLoading || skillsLoading || medicationsLoading;

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Log New Intervention"
        description="Document a clinical intervention you performed."
      />
      <Card>
        <CardHeader>
          <CardTitle>Intervention Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="typeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type of Intervention</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select an intervention type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {interventionTypes?.map((type) => (
                            <SelectItem key={type.id} value={type.id}>
                              {type.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="medicationIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Medication(s) Involved</FormLabel>
                      <Controller
                        control={form.control}
                        name="medicationIds"
                        render={({ field }) => (
                            <Select onValueChange={(value) => field.onChange([...(field.value || []), value])} >
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select medications (optional)" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {medications?.map((med) => (
                                        <SelectItem key={med.id} value={med.id} disabled={field.value?.includes(med.id)}>
                                            {med.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                      />
                      <div className="space-x-2 mt-2">
                        {field.value?.map(medId => medications?.find(m => m.id === medId)?.name).join(', ')}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="problem"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Problem / Reason for Intervention</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="e.g., Patient experiencing side effects from high dose..."
                          {...field}
                          rows={4}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="patientInfo"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Patient Information (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="e.g., 65yo male with history of renal impairment..."
                          {...field}
                          rows={2}
                        />
                      </FormControl>
                       <FormDescription>
                        Do not include any personally identifiable information.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="skills"
                render={() => (
                  <FormItem>
                    <div className="mb-4">
                      <FormLabel className="text-base">Skills Utilized</FormLabel>
                      <FormDescription>
                        Select all skills that apply to this intervention.
                      </FormDescription>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {skills?.map((item) => (
                        <FormField
                          key={item.id}
                          control={form.control}
                          name="skills"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={item.id}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(item.id)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value, item.id])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== item.id
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  {item.name}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <FormField
                control={form.control}
                name="risk"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Patient Risk Level</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-1"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Low" />
                          </FormControl>
                          <FormLabel className="font-normal">Low</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Moderate" />
                          </FormControl>
                          <FormLabel className="font-normal">Moderate</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="High" />
                          </FormControl>
                          <FormLabel className="font-normal">High</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Extreme" />
                          </FormControl>
                          <FormLabel className="font-normal">Extreme</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
                <FormField
                    control={form.control}
                    name="outcome"
                    render={({ field }) => (
                    <FormItem className="space-y-3">
                        <FormLabel>Intervention Outcome</FormLabel>
                        <FormControl>
                        <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-col space-y-1"
                        >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                                <RadioGroupItem value="Accepted" />
                            </FormControl>
                            <FormLabel className="font-normal">Accepted</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                                <RadioGroupItem value="Not Accepted" />
                            </FormControl>
                            <FormLabel className="font-normal">Not Accepted</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                                <RadioGroupItem value="Pending" />
                            </FormControl>
                            <FormLabel className="font-normal">Pending</FormLabel>
                            </FormItem>
                        </RadioGroup>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
             </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => router.back()}>
                  Cancel
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Intervention
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  );
}
