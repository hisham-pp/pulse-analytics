"use client";

import Table, { type TableProps } from "@mui/material/Table";
import TableBody, { type TableBodyProps } from "@mui/material/TableBody";
import TableCell, { type TableCellProps } from "@mui/material/TableCell";
import TableContainer, {
  type TableContainerProps,
} from "@mui/material/TableContainer";
import TableHead, { type TableHeadProps } from "@mui/material/TableHead";
import TableRow, { type TableRowProps } from "@mui/material/TableRow";

export type CoreTableContainerProps = TableContainerProps;
export function CoreTableContainer(props: CoreTableContainerProps) {
  return <TableContainer {...props} />;
}

export type CoreTableProps = TableProps;
export function CoreTable(props: CoreTableProps) {
  return <Table {...props} />;
}

export type CoreTableHeadProps = TableHeadProps;
export function CoreTableHead(props: CoreTableHeadProps) {
  return <TableHead {...props} />;
}

export type CoreTableBodyProps = TableBodyProps;
export function CoreTableBody(props: CoreTableBodyProps) {
  return <TableBody {...props} />;
}

export type CoreTableRowProps = TableRowProps;
export function CoreTableRow(props: CoreTableRowProps) {
  return <TableRow {...props} />;
}

export type CoreTableCellProps = TableCellProps;
export function CoreTableCell(props: CoreTableCellProps) {
  return <TableCell {...props} />;
}
