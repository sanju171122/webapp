
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Loader2, Edit } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { doc, updateDoc, collection } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useEffect, useState, useMemo } from 'react';
import type { City, Institute } from '@/lib/types';

const profileSchema = z.object({
  name: z.string().min(1, 'Full name is required'),
  phone: z.string().optional().or(z.literal('')),
  dob: z.date().optional(),
  gender: z.string().optional(),
  cityId: z.string().optional(),
  instituteId: z.string().optional(),
  education: z.string().optional(),
  practiceType: z.string().optional(),
  license: z.string().optional(),
  experienceYears: z.coerce.number().min(0).optional(),
  specialization: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const ProfileDisplayField = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div className="space-y-1">
    <p className="text-sm font-medium text-muted-foreground">{label}</p>
    <p className="text-base font-semibold">{value || '-'}</p>
  </div>
);

export default function PharmacistProfilePage() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: cities, isLoading: citiesLoading } = useCollection<City>(() => firestore ? collection(firestore, 'cities') : null, [firestore]);
  const { data: institutes, isLoading: institutesLoading } = useCollection<Institute>(() => firestore ? collection(firestore, 'institutes') : null, [firestore]);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      phone: '',
      dob: undefined,
      gender: '',
      license: '',
      experienceYears: 0,
      education: '',
      practiceType: '',
      specialization: '',
      cityId: '',
      instituteId: '',
    },
  });

  useEffect(() => {
    if (user?.profile) {
      form.reset({
        name: user.profile.name || '',
        phone: user.profile.phone || '',
        dob: user.profile.dob && !isNaN(new Date(user.profile.dob).getTime()) ? new Date(user.profile.dob) : undefined,
        gender: user.profile.gender || '',
        license: user.profile.license || '',
        experienceYears: user.profile.experienceYears || 0,
        education: user.profile.education || '',
        practiceType: user.profile.practiceType || '',
        specialization: Array.isArray(user.profile.specialization) ? user.profile.specialization.join(', ') : '',
        cityId: user.profile.cityId || '',
        instituteId: user.profile.instituteId || '',
      });
    }
  }, [user, form]);
  
  const onSubmit = async (data: ProfileFormValues) => {
    if (!user || !firestore) {
      toast({
        title: 'Error',
        description: 'You must be logged in to update your profile.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        'profile.name': data.name,
        'profile.phone': data.phone,
        'profile.dob': data.dob ? format(data.dob, 'yyyy-MM-dd') : null,
        'profile.gender': data.gender,
        'profile.license': data.license,
        'profile.experienceYears': data.experienceYears,
        'profile.education': data.education,
        'profile.practiceType': data.practiceType,
        'profile.specialization': data.specialization ? data.specialization.split(',').map(s => s.trim()) : [],
        'profile.cityId': data.cityId,
        'profile.instituteId': data.instituteId,
        updatedAt: Date.now(),
      });

      toast({
        title: 'Profile Updated',
        description: 'Your profile has been successfully updated.',
      });
      setIsEditing(false);

    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Update Failed',
        description: 'An error occurred while updating your profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (user?.profile) {
      form.reset({
        name: user.profile.name || '',
        phone: user.profile.phone || '',
        dob: user.profile.dob && !isNaN(new Date(user.profile.dob).getTime()) ? new Date(user.profile.dob) : undefined,
        gender: user.profile.gender || '',
        license: user.profile.license || '',
        experienceYears: user.profile.experienceYears || 0,
        education: user.profile.education || '',
        practiceType: user.profile.practiceType || '',
        specialization: Array.isArray(user.profile.specialization) ? user.profile.specialization.join(', ') : '',
        cityId: user.profile.cityId || '',
        instituteId: user.profile.instituteId || '',
      });
    }
    setIsEditing(false);
  };
  
  const cityName = useMemo(() => {
    if (!user?.profile?.cityId || !cities) return '-';
    return cities.find(c => c.cityId === user.profile.cityId)?.name || user.profile.cityId;
  }, [user?.profile?.cityId, cities]);

  const instituteName = useMemo(() => {
    if (!user?.profile?.instituteId || !institutes) return '-';
    return institutes.find(i => i.instituteId === user.profile.instituteId)?.name || user.profile.instituteId;
  }, [user?.profile?.instituteId, institutes]);


  if (userLoading || citiesLoading || institutesLoading) {
    return (
        <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    )
  }

  const renderDisplayMode = () => (
    <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <ProfileDisplayField label="Full Name" value={user?.profile?.name} />
            <ProfileDisplayField label="Email" value={user?.email} />
            <ProfileDisplayField label="Phone Number" value={user?.profile?.phone} />
            <ProfileDisplayField label="Date of Birth" value={user?.profile?.dob && !isNaN(new Date(user.profile.dob).getTime()) ? format(new Date(user.profile.dob), 'PPP') : '-'} />
            <ProfileDisplayField label="Gender" value={user?.profile?.gender} />
            <ProfileDisplayField label="License Number" value={user?.profile?.license} />
            <ProfileDisplayField label="Years of Experience" value={user?.profile?.experienceYears} />
            <ProfileDisplayField label="Education" value={user?.profile?.education} />
            <ProfileDisplayField label="Practice Type" value={user?.profile?.practiceType} />
            <ProfileDisplayField 
                label="Specializations" 
                value={Array.isArray(user?.profile?.specialization) ? user.profile.specialization.join(', ') : '-'} 
            />
            <ProfileDisplayField label="City" value={cityName} />
            <ProfileDisplayField label="Institute" value={instituteName} />
        </div>
    </div>
  );

  const renderEditMode = () => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input placeholder="John Doe" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number</FormLabel>
                <FormControl>
                  <Input placeholder="+1 234 567 890" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="dob"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Date of Birth</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={'outline'}
                        className={cn(
                          'pl-3 text-left font-normal',
                          !field.value && 'text-muted-foreground'
                        )}
                      >
                        {field.value ? format(field.value, 'PPP') : <span>Pick a date</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gender</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a gender" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="license"
            render={({ field }) => (
              <FormItem>
                <FormLabel>License Number</FormLabel>
                <FormControl>
                  <Input placeholder="PHA-123456" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
            <FormField
            control={form.control}
            name="experienceYears"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Years of Experience</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="5" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="education"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Education</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select education level" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="BPharm">BPharm</SelectItem>
                    <SelectItem value="MPharm">MPharm</SelectItem>
                    <SelectItem value="PharmD">PharmD</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="practiceType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Practice Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select practice type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Community">Community</SelectItem>
                    <SelectItem value="Hospital">Hospital</SelectItem>
                    <SelectItem value="Clinical">Clinical</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="specialization"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Specializations</FormLabel>
                <FormControl>
                  <Input placeholder="Cardiology, Oncology, etc." {...field} />
                </FormControl>
                  <p className="text-xs text-muted-foreground">Enter specializations separated by commas.</p>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="cityId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>City</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a city" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {cities?.map((city) => <SelectItem key={city.cityId} value={city.cityId}>{city.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="instituteId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Institute</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an institute" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {institutes?.map((institute) => <SelectItem key={institute.instituteId} value={institute.instituteId}>{institute.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </div>
      </form>
    </Form>
  );
  
  return (
    <>
      <PageHeader
        title="Your Profile"
        description="View and manage your personal and professional information."
      >
        {!isEditing && (
            <Button onClick={() => setIsEditing(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit Profile
            </Button>
        )}
      </PageHeader>
      <Card>
        <CardHeader>
            <CardTitle>Pharmacist Information</CardTitle>
            <CardDescription>
                {isEditing ? "Update your details below." : "This information is used across the platform."}
            </CardDescription>
        </CardHeader>
        <CardContent>
            {isEditing ? renderEditMode() : renderDisplayMode()}
        </CardContent>
      </Card>
    </>
  );
}
