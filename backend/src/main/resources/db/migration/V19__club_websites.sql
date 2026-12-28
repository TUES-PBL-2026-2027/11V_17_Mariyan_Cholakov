-- A club's own site or booking page, from docs/data/clubs-sofia.csv; NULL where none is known.
ALTER TABLE clubs ADD COLUMN website_url varchar(300);

UPDATE clubs SET website_url = 'https://tennisclub15-40.com/'
WHERE name = '15/40';
UPDATE clubs SET website_url = 'https://tennisbooking.bg/club/43/contact/'
WHERE name = 'ТК Раковски-Бомел 9';
UPDATE clubs SET website_url = 'https://360tennis.bg/'
WHERE name = '360 Тенис клуб (бившият БСФС)';
UPDATE clubs SET website_url = 'https://sport.lozenetz-hospital.bg/%D0%A1%D0%BF%D0%BE%D1%80%D1%82/%D0%A2%D0%B5%D0%BD%D0%B8%D1%81-%D0%BD%D0%B0-%D0%BA%D0%BE%D1%80%D1%82/l4'
WHERE name = 'СОК УМБАЛ Лозенец';
UPDATE clubs SET website_url = 'https://mgtennisclub.com/courts/mg-paradise-krastova-vada-club2.html'
WHERE name = 'MG Парадайс - Кръстова вада';
UPDATE clubs SET website_url = 'http://miridrujba.com/'
WHERE name = 'ТК Мир и Дружба';
UPDATE clubs SET website_url = 'https://www.vitoshaparkhotel.com/sport-center/'
WHERE name = 'Парк Хотел Витоша';
UPDATE clubs SET website_url = 'https://baroccosport.com/contakti.html'
WHERE name = 'Бароккоспорт';
UPDATE clubs SET website_url = 'https://sportolympique.jimdofree.com/'
WHERE name = 'Спорт Олимпик - тенис';
UPDATE clubs SET website_url = 'https://tennisclubzvezda.com/'
WHERE name = 'ТК Звезда ВСУ Л. Каравелов - Мултиспорт';
UPDATE clubs SET website_url = 'https://tennisbooking.bg/club/53/contact/'
WHERE name = 'TK SBS';
