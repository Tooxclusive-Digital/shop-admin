"use client";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/shared/ui/sheet";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import { WeeklyHoursEditor } from "./weekly-hours-editor";
import { DateOverridesEditor } from "./date-overrides-editor";
import type { BookingResource } from "../types/resource.type";

type Props = {
  open: boolean;
  onClose: () => void;
  resource: BookingResource | null;
};

export function AvailabilitySheet({ open, onClose, resource }: Props) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent className="flex flex-col h-full p-0 gap-0 w-full sm:max-w-[550px] bg-white">
        <SheetHeader className="px-4 pt-6 pb-4 border-b shrink-0">
          <SheetTitle>Availability</SheetTitle>
          <SheetDescription>
            {resource?.name
              ? `Working hours for ${resource.name}.`
              : "Working hours."}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0 px-4 py-4">
          {resource && (
            <Tabs defaultValue="weekly">
              <TabsList>
                <TabsTrigger value="weekly">Weekly hours</TabsTrigger>
                <TabsTrigger value="overrides">Date overrides</TabsTrigger>
              </TabsList>
              <TabsContent value="weekly" className="pt-4">
                <WeeklyHoursEditor resourceId={resource.id} onSaved={onClose} />
              </TabsContent>
              <TabsContent value="overrides" className="pt-4">
                <DateOverridesEditor resourceId={resource.id} />
              </TabsContent>
            </Tabs>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
