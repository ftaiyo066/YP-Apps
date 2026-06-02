"use client";

import { useMemo, useState } from "react";
import { createSale } from "@/server/sales/actions";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type EventOption = { id: string; name: string; event_date: string };
type CustomerOption = {
  id: string;
  name: string;
  group_name: string | null;
  customer_favorite_models?: { model_id: string }[];
};
type ModelOption = { id: string; name: string };
type ProductOption = { id: string; name: string };
type EventProductOption = {
  event_id: string;
  product_id: string;
  event_price: number;
  products: ProductOption | ProductOption[] | null;
};
type BenefitOption = { id: string; name: string };

function productName(product: ProductOption | ProductOption[] | null) {
  const item = Array.isArray(product) ? product[0] : product;
  return item?.name ?? "商品";
}

export function SalesEntryForm({
  events,
  customers,
  models,
  eventProducts,
  benefits,
  defaultEventId,
  canOverrideInventory,
}: {
  events: EventOption[];
  customers: CustomerOption[];
  models: ModelOption[];
  eventProducts: EventProductOption[];
  benefits: BenefitOption[];
  defaultEventId?: string;
  canOverrideInventory: boolean;
}) {
  const [eventId, setEventId] = useState(defaultEventId ?? events[0]?.id ?? "");
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [favoriteModelId, setFavoriteModelId] = useState("");
  const [inventoryModelId, setInventoryModelId] = useState("");
  const [rows, setRows] = useState(
    Array.from({ length: 5 }, () => ({ productId: "", quantity: "" })),
  );

  const filteredCustomers = useMemo(() => {
    const query = customerQuery.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) =>
      `${customer.name} ${customer.group_name ?? ""}`.toLowerCase().includes(query),
    );
  }, [customerQuery, customers]);

  const selectedCustomer = customers.find((customer) => customer.id === customerId);
  const favoriteIds = selectedCustomer?.customer_favorite_models?.map((item) => item.model_id) ?? [];
  const prioritizedModels = [
    ...models.filter((model) => favoriteIds.includes(model.id)),
    ...models.filter((model) => !favoriteIds.includes(model.id)),
  ];

  const productsForEvent = eventProducts.filter((item) => item.event_id === eventId);
  const priceByProduct = new Map(productsForEvent.map((item) => [item.product_id, item.event_price]));
  const total = rows.reduce((sum, row) => {
    const price = priceByProduct.get(row.productId) ?? 0;
    const quantity = Number.parseInt(row.quantity || "0", 10);
    return sum + price * quantity;
  }, 0);

  return (
    <form action={createSale} className="space-y-4">
      <input name="event_id" type="hidden" value={eventId} />
      <input name="customer_id" type="hidden" value={customerId} />
      <Card>
        <CardHeader>
          <CardTitle>売上入力</CardTitle>
          <p className="text-sm text-slate-500">イベント中の連続入力向けフォームです。</p>
        </CardHeader>
        <div className="space-y-4">
          <label className="block space-y-2 text-sm font-medium">
            <span>イベント</span>
            <Select value={eventId} onChange={(event) => setEventId(event.target.value)}>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name}
                </option>
              ))}
            </Select>
          </label>

          <label className="block space-y-2 text-sm font-medium">
            <span>顧客検索</span>
            <Input
              value={customerQuery}
              onChange={(event) => setCustomerQuery(event.target.value)}
              placeholder="顧客名・所属で検索"
            />
          </label>

          <label className="block space-y-2 text-sm font-medium">
            <span>購入した顧客</span>
            <Select value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
              {filteredCustomers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                  {customer.group_name ? ` / ${customer.group_name}` : ""}
                </option>
              ))}
            </Select>
          </label>

          <label className="block space-y-2 text-sm font-medium">
            <span>推しモデル</span>
            <Select
              name="favorite_model_id"
              value={favoriteModelId}
              onChange={(event) => {
                setFavoriteModelId(event.target.value);
                setInventoryModelId(event.target.value);
              }}
              required
            >
              <option value="">選択してください</option>
              {prioritizedModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {favoriteIds.includes(model.id) ? "推し候補: " : ""}
                  {model.name}
                </option>
              ))}
            </Select>
          </label>

          <label className="block space-y-2 text-sm font-medium">
            <span>減算する在庫</span>
            <Select
              name="inventory_model_id"
              value={inventoryModelId}
              onChange={(event) => setInventoryModelId(event.target.value)}
            >
              <option value="">イベント全体在庫</option>
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>購入明細</CardTitle>
        </CardHeader>
        <div className="space-y-3">
          {rows.map((row, index) => {
            const price = priceByProduct.get(row.productId) ?? 0;
            const quantity = Number.parseInt(row.quantity || "0", 10);
            return (
              <div className="grid grid-cols-[1fr_88px] gap-2 rounded-lg border border-slate-200 p-3" key={index}>
                <Select
                  name="product_id"
                  value={row.productId}
                  onChange={(event) => {
                    const nextRows = [...rows];
                    nextRows[index] = { ...row, productId: event.target.value };
                    setRows(nextRows);
                  }}
                >
                  <option value="">商品を選択</option>
                  {productsForEvent.map((item) => (
                    <option key={item.product_id} value={item.product_id}>
                      {productName(item.products)} / {formatCurrency(item.event_price)}
                    </option>
                  ))}
                </Select>
                <Input
                  name="quantity"
                  min="0"
                  type="number"
                  inputMode="numeric"
                  placeholder="数量"
                  value={row.quantity}
                  onChange={(event) => {
                    const nextRows = [...rows];
                    nextRows[index] = { ...row, quantity: event.target.value };
                    setRows(nextRows);
                  }}
                />
                <p className="col-span-2 text-right text-sm text-slate-600">
                  小計: {formatCurrency(price * quantity)}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>特典・メモ</CardTitle>
        </CardHeader>
        <div className="space-y-3">
          <div className="grid gap-2">
            {benefits.map((benefit) => (
              <label key={benefit.id} className="flex items-center gap-2 text-sm">
                <input name="benefit_ids" type="checkbox" value={benefit.id} />
                {benefit.name}
              </label>
            ))}
          </div>
          <Textarea name="memo" placeholder="メモ" />
          {canOverrideInventory ? (
            <label className="flex items-center gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
              <input name="allow_inventory_override" type="checkbox" />
              在庫不足を警告確認済みとして強制登録する
            </label>
          ) : null}
        </div>
      </Card>

      <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white p-4 shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">合計</p>
            <p className="text-2xl font-bold">{formatCurrency(total)}</p>
          </div>
          <Button className="min-h-12 px-8" type="submit">
            登録
          </Button>
        </div>
      </div>
    </form>
  );
}
