'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { addDays, startOfMonth } from 'date-fns';
import { getStoreCalendarDate } from '@/lib/store-date';

const DatePickerContext = createContext(null);

export const DatePickerProvider = (props: any) => {
	const today = getStoreCalendarDate();
	const [date, setDate] = useState({ from: startOfMonth(today), to: addDays(today, 0), selected: 'm' });
	const { children, ...others } = props;

	const onChange = useCallback(
		(state: any) => {
			setDate({ ...(state == undefined && { ...date }), ...state, selected: state?.selected ?? 'none' });
		},
		[date]
	);

	const value = useMemo(() => {
		return { date, onChange };
	}, [date, onChange]);

	return (
		<DatePickerContext.Provider value={value} {...others}>
			{children}
		</DatePickerContext.Provider>
	);
};

export const useDate = () => {
	const context = useContext<any>(DatePickerContext);
	if (context === undefined) {
		throw new Error(`useUser must be used within a DatePickerContext.`);
	}
	return context;
};