// ESC/POS Thermal Printer Module
// Supports USB printers, with fallback to console log
// FIXED: Compatible with SQL.js (db.exec instead of prepare/get/all)

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

// For USB printers - will attempt to use node-escpos if available
let escpos, USB;
try {
  escpos = require('escpos');
  USB = require('escpos-usb');
} catch (e) {
  console.log('[Printer] escpos modules not installed, using fallback');
}

async function printReceipt(saleId, db) {
  try {
    // Fetch sale data using SQL.js exec method
    const saleResult = db.exec(`
      SELECT s.*, u.full_name as cashier_name
      FROM sales s
      JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
    `, [saleId]);
    
    if (!saleResult.length || saleResult[0].values.length === 0) {
      throw new Error('Sale not found');
    }
    
    const saleColumns = saleResult[0].columns;
    const saleRow = saleResult[0].values[0];
    const sale = {};
    saleColumns.forEach((col, idx) => {
      sale[col] = saleRow[idx];
    });
    
    // Fetch items
    const itemsResult = db.exec(`
      SELECT si.*, p.name
      FROM sale_items si
      JOIN products p ON p.id = si.product_id
      WHERE si.sale_id = ?
    `, [saleId]);
    
    const items = [];
    if (itemsResult.length > 0 && itemsResult[0].values.length > 0) {
      const itemColumns = itemsResult[0].columns;
      for (const row of itemsResult[0].values) {
        const item = {};
        itemColumns.forEach((col, idx) => {
          item[col] = row[idx];
        });
        items.push(item);
      }
    }
    
    // Build receipt content
    const receipt = buildReceiptContent(sale, items);
    
    // Try to print via USB
    const printed = await printViaUSB(receipt);
    
    if (!printed) {
      // Fallback: save to file and open print dialog
      const receiptPath = path.join(process.env.TEMP || '/tmp', `receipt_${sale.receipt_no}.txt`);
      fs.writeFileSync(receiptPath, receipt);
      console.log(`[Printer] Receipt saved to ${receiptPath}`);
      
      // On Windows, try to print via notepad
      if (process.platform === 'win32') {
        exec(`notepad /p "${receiptPath}"`, (err) => {
          if (err) console.error('[Printer] Windows print failed:', err);
        });
      }
    }
    
    return true;
  } catch (error) {
    console.error('[Printer] Error:', error);
    return false;
  }
}

function buildReceiptContent(sale, items) {
  const storeName = 'YOUR STORE NAME';
  const separator = '================================';
  const lineWidth = 48;
  
  let receipt = [];
  
  // Header
  receipt.push(centerText(storeName, lineWidth));
  receipt.push(centerText('Receipt', lineWidth));
  receipt.push(separator);
  receipt.push(`Receipt #: ${sale.receipt_no}`);
  receipt.push(`Date: ${new Date(sale.datetime).toLocaleString()}`);
  receipt.push(`Cashier: ${sale.cashier_name}`);
  receipt.push(separator);
  
  // Items
  receipt.push(formatItemRow('Item', 'Qty', 'Price', 'Total', lineWidth));
  receipt.push(separator);
  
  for (const item of items) {
    const name = (item.name || 'Unknown').substring(0, 20);
    const qty = item.quantity;
    const price = parseFloat(item.unit_price || 0).toFixed(2);
    const total = parseFloat(item.total || 0).toFixed(2);
    receipt.push(formatItemRow(name, qty, price, total, lineWidth));
    
    if (item.discount_amount > 0) {
      receipt.push(`  Discount: -$${parseFloat(item.discount_amount).toFixed(2)}`);
    }
  }
  
  receipt.push(separator);
  
  // Totals
  receipt.push(`Subtotal: ${rightPad('$' + parseFloat(sale.subtotal || 0).toFixed(2), lineWidth)}`);
  if (sale.discount_total > 0) {
    receipt.push(`Discount: ${rightPad('-$' + parseFloat(sale.discount_total).toFixed(2), lineWidth)}`);
  }
  receipt.push(`Tax (16%): ${rightPad('$' + parseFloat(sale.tax_amount || 0).toFixed(2), lineWidth)}`);
  receipt.push(separator);
  receipt.push(`TOTAL: ${rightPad('$' + parseFloat(sale.total || 0).toFixed(2), lineWidth)}`);
  receipt.push(separator);
  
  // Payment breakdown
  receipt.push('Payment:');
  if (sale.cash_paid > 0) receipt.push(`  Cash: $${parseFloat(sale.cash_paid).toFixed(2)}`);
  if (sale.mobile_paid > 0) receipt.push(`  Mobile: $${parseFloat(sale.mobile_paid).toFixed(2)}`);
  if (sale.card_paid > 0) receipt.push(`  Card: $${parseFloat(sale.card_paid).toFixed(2)}`);
  
  receipt.push(separator);
  receipt.push(centerText('Thank you for shopping!', lineWidth));
  receipt.push(centerText('Have a great day!', lineWidth));
  receipt.push('\n\n\n'); // Feed paper for cutting
  
  return receipt.join('\n');
}

function centerText(text, width) {
  const padding = Math.max(0, Math.floor((width - text.length) / 2));
  return ' '.repeat(padding) + text;
}

function rightPad(text, width) {
  const padding = Math.max(0, width - text.length);
  return ' '.repeat(padding) + text;
}

function formatItemRow(name, qty, price, total, width) {
  const line = `${name.substring(0, 20)} ${qty} x ${price} = ${total}`;
  return line.substring(0, width);
}

async function printViaUSB(receiptText) {
  if (!escpos || !USB) {
    console.log('[Printer] ESC/POS modules not available');
    return false;
  }
  
  return new Promise((resolve) => {
    try {
      const device = new USB();
      const printer = new escpos.Printer(device);
      
      device.open(function(err) {
        if (err) {
          console.error('[Printer] USB open failed:', err);
          resolve(false);
          return;
        }
        
        printer
          .font('a')
          .align('ct')
          .size(1, 1)
          .text(receiptText)
          .cut()
          .close();
        
        resolve(true);
      });
    } catch (error) {
      console.error('[Printer] USB error:', error);
      resolve(false);
    }
  });
}

module.exports = { printReceipt };