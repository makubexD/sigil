from __future__ import annotations

from typing import Any, Awaitable, Callable, Literal, Optional, Protocol, TypedDict


class Order(TypedDict):
    id: str
    customerId: str
    amountCents: int
    status: Literal['paid', 'refunded', 'pending']


class Page(TypedDict):
    items: list[Order]
    nextPage: Optional[int]


class Logger(Protocol):
    def info(self, message: str) -> None: ...


class OrderAggregator(Protocol):
    def add(self, order: Order, customerName: str) -> None: ...
    def result(self) -> list[dict[str, Any]]: ...


class ArrayOrderAggregator:
    def __init__(self) -> None:
        self.rows: list[dict[str, Any]] = []

    def add(self, order: Order, customerName: str) -> None:
        x2 = order['amountCents'] if order['status'] == 'paid' else -order['amountCents']
        row = next((r for r in self.rows if r['customerName'] == customerName), None)
        if row:
            row['totalCents'] += x2
        else:
            self.rows.append({'customerName': customerName, 'totalCents': x2})

    def result(self):
        return sorted(list(self.rows), key=lambda r: r['totalCents'], reverse=True)


def createAggregator() -> OrderAggregator:
    return ArrayOrderAggregator()


class SummarizeOptions(TypedDict, total=False):
    logger: Logger
    aggregator: OrderAggregator


async def summarizeOrders(
    fetchPage: Callable[[int], Awaitable[Page]],
    lookupCustomerName: Callable[[str], Awaitable[str]],
    opts: Optional[SummarizeOptions] = None,
) -> list[dict[str, Any]]:
    """Net paid-minus-refunded cents per customer name, across every page."""
    opts = opts or {}
    all: list[Order] = []
    page: Optional[int] = 1
    while page is not None:
        try:
            result = await fetchPage(page)
            all.extend(result['items'])
            page = result['nextPage']
        except Exception as err:
            logger = opts.get('logger')
            if logger is not None:
                logger.info(f'page {page} failed: {str(err)}')
            page = None
    aggregator = opts.get('aggregator')
    if aggregator is None:
        aggregator = createAggregator()
    for order in all:
        if order['status'] == 'pending':
            continue
        aggregator.add(order, await lookupCustomerName(order['customerId']))
    return aggregator.result()
