-- Locations of the clubs that were seeded without one.

UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3054244, 42.6786159), 4326)::geography
WHERE name = 'ТК Раковски-Бомел 9';
UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3368341, 42.6760004), 4326)::geography
WHERE name = 'Свети Йоан Спортен комплекс';
UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3112757, 42.6646141), 4326)::geography
WHERE name = 'СОК УМБАЛ Лозенец';
UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3493007, 42.6910035), 4326)::geography
WHERE name = 'Тенис клуб „Каратанчева“';
UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3510256, 42.6575477), 4326)::geography
WHERE name = 'ТК Мир и Дружба';
UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3546250, 42.6603598), 4326)::geography
WHERE name = 'ТК 1882';
UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3531403, 42.6570207), 4326)::geography
WHERE name = 'Парк Хотел Витоша';
UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3532994, 42.6508995), 4326)::geography
WHERE name = 'Бароккоспорт';
UPDATE clubs SET location = ST_SetSRID(ST_MakePoint(23.3676065, 42.6362569), 4326)::geography
WHERE name = 'Овергаз Арена Тенис';
