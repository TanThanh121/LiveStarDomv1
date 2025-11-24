import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Stream } from '@/types';

interface StreamCardProps {
  stream: Stream;
}

export default function StreamCard({ stream }: StreamCardProps) {
  return (
    <Card>
      <CardHeader>
        <img src={stream.thumbnail} alt={stream.title} className="w-full h-32 object-cover" />
      </CardHeader>
      <CardContent>
        <CardTitle>{stream.title}</CardTitle>
        <Badge>{stream.category}</Badge>
        <p>{stream.viewerCount} viewers</p>
      </CardContent>
    </Card>
  );
}