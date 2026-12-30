-- Credit notes reduce net revenue. Exclude free items and negative prices.
SELECT Country, strftime('%Y-%m', InvoiceDate) AS period,
       ROUND(SUM(CASE WHEN Quantity>0 THEN Quantity*UnitPrice ELSE 0 END),2) AS gross,
       ROUND(-SUM(CASE WHEN Quantity<0 THEN Quantity*UnitPrice ELSE 0 END),2) AS credits,
       COUNT(DISTINCT CASE WHEN Quantity>0 THEN InvoiceNo END) AS orders
FROM lines WHERE UnitPrice>0
GROUP BY Country, period ORDER BY period
