import { Logo } from '@/components/logo';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-primary">
          <Logo className="h-20 w-auto" />
          <h1 className="mt-4 text-4xl font-bold text-foreground">pharmaland</h1>
          <p className="text-muted-foreground">Capture your impact, Elevate your promotion</p>
        </div>
        {children}
      </div>
    </div>
  );
}
