// ... existing code ...
const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

const pg = require('./db/db');

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.get('/api/ad-promotions', async (req, res) => {
    // Logic to get ad promotions
    // const { date } = req.query; // Get the date from query parameters

    try {
        const result = await pg.query(`
            SELECT p.id, p.title, p.subtitle, p.start_at, p.total_price, p.payment_status, 
                   pi.item_id, i.title AS item_title, i.description AS item_description, 
                   i.image_url AS item_image_url, i.price AS item_price
            FROM promotion p
            LEFT JOIN promotion_items pi ON p.id = pi.promotion_id
            LEFT JOIN items i ON pi.item_id = i.id
        `);

        // Format the response
        const promotions = result.rows.reduce((acc, row) => {
            const { id, title, subtitle, start_at, total_price, payment_status, item_id, item_title, item_description, item_image_url, item_price } = row;

            // Check if the promotion already exists in the accumulator
            let promotion = acc.find(p => p.id === id);
            if (!promotion) {
                promotion = {
                    id,
                    title,
                    subtitle,
                    start_at,
                    total_price,
                    payment_status,
                    items: []
                };
                acc.push(promotion);
            }

            // If there is an item, add it to the promotion's items
            if (item_id) {
                promotion.items.push({
                    id: item_id,
                    title: item_title,
                    description: item_description,
                    image_url: item_image_url,
                    price: item_price
                });
            }

            return acc;
        }, []);

        if (result.rows.length === 0) {
            return res.status(404).send('No ad bookings found for this date');
        }

        res.status(200).json(promotions);
    } catch (error) {
        console.error('Error fetching ad bookings:', error);
        res.status(500).send('Internal Server Error');
    }
});

// New route to list all available items
app.get('/api/items', async (req, res) => {
    try {
        const result = await pg.query(`SELECT * FROM items`);

        if (result.rows.length === 0) {
            return res.status(404).send('No items available');
        }
        // console.log(result.rows);

        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Error fetching items:', error);
        res.status(500).send('Internal Server Error');
    }
});

// Items Search
app.post('/api/items', async (req, res) => {
    const { searchTerm } = req.body;

    if (!searchTerm) {
        return res.status(400).send('Search term is required');
    }

    try {
        const result = await pg.query(
            `SELECT * FROM items WHERE title ILIKE $1 LIMIT 5`, 
            [`%${searchTerm}%`]
        );

        res.status(200).json({ items: result.rows });
    } catch (error) {
        console.error('Error fetching items:', error);
        res.status(500).send('Internal Server Error');
    }
});

// Create an ad promotion
app.post('/api/ad-promotions', async (req, res) => {
    const { title, subtitle, date, price, items } = req.body;
    
    try {

        const query = `
            WITH inserted_promotion AS (
                INSERT INTO promotion (title, subtitle, start_at, total_price, payment_status)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING id
            )
            INSERT INTO promotion_items (promotion_id, item_id)
            SELECT inserted_promotion.id, unnest($6::uuid[])
            FROM inserted_promotion;
        `;

        // Prepare values for the query
        const values = [
            title,
            subtitle,
            date,
            price,
            false, // Assuming payment_status is false initially
            items.map(item => item.id)
        ];

        await pg.query(query, values)
        
        res.status(201).json({ message: 'Ad booking created successfully' });
    } catch (error) {
        console.error('Error creating ad booking:', error);
        res.status(500).send('Internal Server Error');
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
// ... existing code ...