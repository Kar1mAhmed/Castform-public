import { CheckCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { ConnectedPhoneNumber } from '../api';

interface ConnectedNumberCardProps {
  phoneNumber: ConnectedPhoneNumber;
  onDisconnect: () => void;
}

export function ConnectedNumberCard({ phoneNumber, onDisconnect }: ConnectedNumberCardProps) {
  return (
    <Card className="border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/20">
            <Phone className="h-6 w-6 text-green-600 dark:text-green-400" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-xl text-gray-900 dark:text-gray-100">
              Connected Phone Number
            </CardTitle>
            <CardDescription>Active and ready for calls</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-600 dark:bg-gray-700/50">
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {phoneNumber.number}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{phoneNumber.name}</p>
          </div>
          <span className="flex items-center gap-2 text-sm font-medium text-green-600 dark:text-green-400">
            <CheckCircle className="h-5 w-5" aria-hidden="true" />
            Connected
          </span>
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
