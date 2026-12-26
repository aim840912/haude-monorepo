import {
  BASE_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  calculateShippingFee,
} from '@haude/types';

/**
 * 訂單計算工具
 * 負責運費、稅金等計算邏輯
 *
 * 運費規則在 @haude/types 的 shipping.ts（前台結帳頁顯示的也是同一份）
 * 台灣食品類商品免營業稅
 */
export class OrderCalculator {
  /**
   * 計算運費
   * @param subtotal 訂單小計
   * @param city 配送城市
   */
  static calculateShippingFee(subtotal: number, city: string): number {
    return calculateShippingFee(subtotal, city);
  }

  /**
   * 計算稅費
   * 台灣目前食品類商品免營業稅，這裡預留稅費計算邏輯
   * @param _subtotal 訂單小計（預留參數，未來可能需要）
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static calculateTax(_subtotal: number): number {
    return 0;
  }

  /**
   * 計算訂單總金額
   */
  static calculateTotal(
    subtotal: number,
    shippingFee: number,
    tax: number,
  ): number {
    return subtotal + shippingFee + tax;
  }

  /**
   * 檢查是否符合免運條件
   */
  static isFreeShipping(subtotal: number): boolean {
    return subtotal >= FREE_SHIPPING_THRESHOLD;
  }

  /**
   * 取得免運門檻
   */
  static getFreeShippingThreshold(): number {
    return FREE_SHIPPING_THRESHOLD;
  }

  /**
   * 取得基本運費
   */
  static getBaseShippingFee(): number {
    return BASE_SHIPPING_FEE;
  }
}
