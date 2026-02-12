'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  SortingState,
  ColumnFiltersState,
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { researchTiersEnum, researchTopicsEnum } from '@/lib/db/schema';
import { Label } from '@/components/ui/label';

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  pageCount: number;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  pageCount,
}: DataTableProps<TData, TValue>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);

  const page = searchParams.get('page') ?? '1';
  
  const createQueryString = React.useCallback(
    (params: Record<string, string | number | null>) => {
      const newSearchParams = new URLSearchParams(searchParams?.toString());
      for (const [key, value] of Object.entries(params)) {
        if (value === null) {
          newSearchParams.delete(key);
        } else {
          newSearchParams.set(key, String(value));
        }
      }
      return newSearchParams.toString();
    },
    [searchParams]
  );
  
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    manualPagination: true,
    manualFiltering: true,
    pageCount,
    state: {
      sorting,
      columnFilters,
      pagination: {
        pageIndex: Number(page) - 1,
        pageSize: 20,
      }
    },
  });

  React.useEffect(() => {
    const params: Record<string, string | number | null> = { page };
    columnFilters.forEach(filter => {
      params[filter.id] = filter.value as string;
    });
    router.push(`${pathname}?${createQueryString(params)}`);
  }, [columnFilters, page, router, pathname, createQueryString]);


  return (
    <div>
        <div className="flex items-center gap-4 py-4">
            <Input
            placeholder="Filter by keyword..."
            value={(table.getColumn('title')?.getFilterValue() as string) ?? ''}
            onChange={(event) =>
                router.push(`${pathname}?${createQueryString({ q: event.target.value || null, page: 1 })}`)
            }
            className="max-w-sm"
            />
            <Select
                value={(table.getColumn('topic')?.getFilterValue() as string) ?? 'all'}
                onValueChange={(value) => {
                    router.push(`${pathname}?${createQueryString({ topic: value === 'all' ? null : value, page: 1 })}`)
                }}
            >
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by topic" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Topics</SelectItem>
                    {researchTopicsEnum.enumValues.map(topic => (
                        <SelectItem key={topic} value={topic}>{topic}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Select
                value={(table.getColumn('tier')?.getFilterValue() as string) ?? 'all'}
                onValueChange={(value) => {
                    router.push(`${pathname}?${createQueryString({ tier: value === 'all' ? null : value, page: 1 })}`)
                }}
            >
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by tier" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Tiers</SelectItem>
                    {researchTiersEnum.enumValues.map(tier => (
                        <SelectItem key={tier} value={tier}>Tier {tier}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Select
                value={(table.getColumn('verified')?.getFilterValue() as string) ?? 'all'}
                onValueChange={(value) => {
                    router.push(`${pathname}?${createQueryString({ verified: value === 'all' ? null : value, page: 1 })}`)
                }}
            >
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by verification" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="true">Verified</SelectItem>
                    <SelectItem value="false">Not Verified</SelectItem>
                </SelectContent>
            </Select>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`${pathname}?${createQueryString({ page: Number(page) - 1 })}`)}
          disabled={Number(page) <= 1}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`${pathname}?${createQueryString({ page: Number(page) + 1 })}`)}
          disabled={Number(page) >= pageCount}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
