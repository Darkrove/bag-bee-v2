"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";
import {
  format,
  startOfMonth,
  startOfYear,
  subDays,
  endOfYear,
  subYears,
} from "date-fns";
import { DateRange } from "react-day-picker";
import { getStoreCalendarDate } from "@/lib/store-date";

import { Button } from "components/ui/button";
import { Calendar } from "components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";

import { cn } from "lib/utils";

import { useDate } from "@/components/context/datepicker-provider";

export default function DatePicker() {
  const { date, onChange } = useDate();

  return (
    <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:gap-0">
      <DatePickerWithRange date={date} onChange={onChange} />
      <DatePickerSelect onChange={onChange} selectedValue={date?.selected} />
    </div>
  );
}

function DatePickerWithRange({
  className,
  date,
  onChange,
}: {
  className?: string;
  date: DateRange;
  onChange: any;
}) {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <div className={cn("grid min-w-0 flex-1 gap-2 sm:flex-none", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "h-[32px] w-full min-w-0 justify-start overflow-hidden !border-border p-2 text-left font-normal hover:bg-accent focus:bg-accent focus-visible:!ring-1 focus-visible:!ring-gray-400 dark:bg-muted dark:hover:opacity-80 sm:mr-px sm:w-[235px] sm:rounded-r-none sm:border-r",
              !date && "text-muted-foreground",
            )}
          >
            <CalendarIcon className={`mr-2 hidden size-4 sm:inline-block`} />
            {date?.from ? (
              date.to ? (
                <span className="min-w-0 truncate">
                  {format(date.from, "LLL dd, y")} -{" "}
                  {format(date.to, "LLL dd, y")}
                </span>
              ) : (
                <span>{format(date.from, "LLL dd, y")}</span>
              )
            ) : (
              <span>Pick a date</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto max-w-[calc(100vw-2rem)] overflow-x-auto p-0" align="start">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={date?.from}
            selected={date}
            onSelect={onChange}
            numberOfMonths={isMobile ? 1 : 2}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function DatePickerSelect({
  onChange,
  selectedValue,
}: {
  onChange: any;
  selectedValue: string;
}) {
  return (
    <Select
      value={selectedValue}
      onValueChange={(selected) => {
        switch (selected) {
          case "tdy": {
            const today = getStoreCalendarDate();
            onChange({
              selected,
              from: today,
              to: today,
            });
            break;
          }
          case "7days": {
            const today = getStoreCalendarDate();
            onChange({
              selected,
              to: today,
              from: subDays(today, 7),
            });
            break;
          }
          case "30days": {
            const today = getStoreCalendarDate();
            onChange({
              selected,
              from: subDays(today, 30),
              to: today,
            });
            break;
          }
          case "m": {
            const today = getStoreCalendarDate();
            onChange({
              selected,
              from: startOfMonth(today),
              to: today,
            });
            break;
          }
          case "y": {
            const today = getStoreCalendarDate();
            onChange({
              selected,
              from: startOfYear(today),
              to: today,
            });
            break;
          }
          case "lasty": {
            const currentDate = getStoreCalendarDate();
            onChange({
              selected,
              from: startOfYear(subYears(currentDate, 1)),
              to: endOfYear(subYears(currentDate, 1)),
            });
            break;
          }
        }
      }}
    >
      <SelectTrigger className="h-[32px] w-full min-w-0 !border-border p-2 hover:bg-accent focus:ring-0 focus-visible:!ring-1 focus-visible:!ring-gray-400 dark:bg-muted dark:hover:opacity-80 sm:w-[160px] sm:shrink-0 sm:rounded-l-none">
        <SelectValue className="truncate" placeholder="Select" />
      </SelectTrigger>
      <SelectContent className="!border-border" position="popper">
        <SelectItem value="none">Select</SelectItem>
        <SelectItem value="tdy">Today</SelectItem>
        <SelectItem value="7days">Last 7 days</SelectItem>
        <SelectItem value="30days">Last 30 days</SelectItem>
        <SelectItem value="m">Month to Date</SelectItem>
        <SelectItem value="y">Year to Date</SelectItem>
        <SelectItem value="lasty">Last Year</SelectItem>
      </SelectContent>
    </Select>
  );
}
