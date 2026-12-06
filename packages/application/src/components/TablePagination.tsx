"use client";

import { useMemo, useState } from "react";
import MuiTablePagination from "@mui/material/TablePagination";

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export function useClientPagination<T>(
  items: readonly T[],
  initialPageSize = 25,
) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, currentPage, pageSize]);

  function handlePageSizeChange(nextSize: number) {
    setPageSize(nextSize);
    setPage(1);
  }

  return {
    page: currentPage,
    pageSize,
    totalItems,
    totalPages,
    paginatedItems,
    setPage,
    setPageSize: handlePageSizeChange,
  };
}

interface TablePaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
  pageSizeOptions?: readonly number[];
  itemLabel?: string;
}

export function TablePagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  itemLabel = "items",
}: TablePaginationProps) {
  if (totalItems === 0) return null;

  return (
    <MuiTablePagination
      component="div"
      count={totalItems}
      page={Math.max(0, page - 1)}
      rowsPerPage={pageSize}
      rowsPerPageOptions={onPageSizeChange ? [...pageSizeOptions] : []}
      labelRowsPerPage={`Rows (${itemLabel}):`}
      onPageChange={(_event, newZeroBasedPage) => {
        onPageChange(newZeroBasedPage + 1);
      }}
      onRowsPerPageChange={
        onPageSizeChange
          ? (event) => {
              onPageSizeChange(Number(event.target.value));
            }
          : undefined
      }
    />
  );
}
