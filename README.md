# Daara Serigne Mor Diop Leybar

Application pour suivre la mémorisation du Coran, élève par élève : fiche de l'élève, enseignant qui le suit, endroit où il s'est arrêté, suivi par semaine ou par mois.

- **Application** : `index.html`, publiée par GitHub Pages (branche `main`).
- **Données** : branche `donnees`, créée à la mise en ligne. Elles sont chiffrées (AES-256) : sans le code d'accès, personne ne peut lire les noms, téléphones et adresses.
- **Démarrage** : l'application s'ouvre directement. Les données restent sur le téléphone jusqu'à la mise en ligne (Réglages, « Partager avec les enseignants », clé GitHub à mettre une seule fois).
- **Accès** : un code pour la direction (tout modifier), un code pour les enseignants (noter les récitations). Un lien fait entrer directement les enseignants.
- **Limite** : la différence entre les deux codes est faite par l'application. Si une personne quitte le daara, créer de nouveaux codes et remplacer la clé GitHub dans les Réglages.
- **Codes perdus** : sans aucun des deux codes, les données ne peuvent pas être récupérées.

Nombre de versets par sourate (Warsh et Hafs) : bibliothèque quran-meta (licence MIT).

Conçu et développé par Abdoukhadre Boye.
