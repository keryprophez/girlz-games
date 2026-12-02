-- @version 2026-12-02 10:00
-- LES ARRIVÉES (2/12) : chaque appareil ouvert demande toutes les 15 s les
-- lettres postées et pas encore ouvertes (la carte « Nouveau message de… »).
-- Cet index leur fait lire ces quelques lignes, jamais toute la table.
-- Pas de point-virgule dans les commentaires : les tests découpent sur lui.
CREATE INDEX lettres_etat ON lettres (etat, jetee);
