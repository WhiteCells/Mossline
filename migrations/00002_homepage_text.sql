-- +goose NO TRANSACTION
-- +goose Up

ALTER TABLE site_appearance
    ADD COLUMN homepage_title VARCHAR(80) NOT NULL DEFAULT 'Mossline',
    ADD COLUMN homepage_subtitle VARCHAR(160) NOT NULL DEFAULT '个人博客，写生活与技术。';

-- +goose Down

ALTER TABLE site_appearance
    DROP COLUMN homepage_subtitle,
    DROP COLUMN homepage_title;
