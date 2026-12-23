export function getDatesInMonth(month: string): string[] {
    // Parse year and month
    const [year, monthStr] = month.split('-');
    const yearNum = parseInt(year, 10);
    const monthNum = parseInt(monthStr, 10);

    // Last day of the month
    const lastDay = new Date(yearNum, monthNum, 0);

    // List the dates
    const dates: string[] = [];
    for (let day = 1; day <= lastDay.getDate(); day++) {
        const date = new Date(yearNum, monthNum - 1, day);
        const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
        dates.push(dateStr);
    }

    return dates;
}

/** The month after `date` as YYYY-M, rolling over to January of the next year. */
export function getNextMonth(date: Date): string {
    const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return `${next.getFullYear()}-${next.getMonth() + 1}`;
}
