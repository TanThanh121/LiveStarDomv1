import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Stream } from '@/types';
import Image from 'next/image';

interface StreamCardProps {
  stream: Stream;
}

export default function StreamCard({ stream }: StreamCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="w-full h-32 relative">
          <Image src={stream.thumbnail} alt={stream.title} fill sizes="100%" className="object-cover" unoptimized />
        </div>
      </CardHeader>
      <CardContent>
        <CardTitle>{stream.title}</CardTitle>
        <Badge>{stream.category}</Badge>
        <p>{stream.viewers} viewers</p>
      </CardContent>
    </Card>
  );
}
