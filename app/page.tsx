import { BlipProvider } from '@/context/BlipContext';
import { BlipApp } from '@/components/BlipApp';

export default function HomePage() {
  return (
    <BlipProvider>
      <BlipApp />
    </BlipProvider>
  );
}
