import { Stethoscope, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SVGProps } from 'react';

export function Logo({ className, ...props }: SVGProps<SVGSVGElement> & {className?: string}) {
  return (
    <div className={cn("flex items-center justify-center text-primary", className)} {...props}>
        <div className="relative flex items-center justify-center h-full w-full">
            <Stethoscope className="w-full h-full" strokeWidth={1.5} />
            <div className="absolute bg-primary rounded-full p-0.5">
                <Plus className="w-1/2 h-1/2 text-primary-foreground" strokeWidth={4} style={{width: '50%', height: '50%'}} />
            </div>
        </div>
    </div>
  );
}
