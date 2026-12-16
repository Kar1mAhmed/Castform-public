import { CheckCircle, Phone } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import type { ConnectedPhoneNumber } from '../api';

interface ConnectedNumberCardProps {
  phoneNumber: ConnectedPhoneNumber;
  onDisconnect: () => void;
}

export function ConnectedNumberCard({ phoneNumber, onDisconnect }: ConnectedNumberCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-success/10 p-2">
            <Phone className="h-6 w-6 text-success" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-xl">Connected Phone Number</CardTitle>
            <CardDescription>Active and ready for calls</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/60 p-4">
          <div>
            <p className="text-2xl font-bold text-foreground">{phoneNumber.number}</p>
            <p className="text-sm text-muted-foreground">{phoneNumber.name}</p>
          </div>
          <Badge variant="success">
            <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Connected
          </Badge>
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="destructive" onClick={onDisconnect} className="w-full">
          Disconnect Number
        </Button>
      </CardFooter>
    </Card>
  );
}
