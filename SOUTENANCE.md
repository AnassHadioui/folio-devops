# Soutenance · Folio

## Introduction à dire

« J’ai réalisé Folio, une bibliothèque de réservation. Une personne choisit un titre et réserve un exemplaire. Le guichet enregistre ensuite le retrait, le retour ou l’annulation.

Je vais vous montrer le cas du dernier exemplaire de *Dune*. Deux lecteurs peuvent avoir la même page ouverte, et chacun voit encore un exemplaire disponible. Le premier qui confirme obtient la réservation. Le second reçoit un conflit. La disponibilité est décidée dans la transaction MySQL. »

## Démonstration en cinq minutes

| Temps | Action | À expliquer |
|---|---|---|
| 0:00–0:45 | Ouvrir le catalogue. Chercher « Piranese » et sélectionner un genre. | « Le catalogue affiche la disponibilité calculée à partir des exemplaires et des réservations actives. » |
| 0:45–2:00 | Ouvrir deux onglets à l’avance et afficher le formulaire de réservation de *Dune* dans les deux. Confirmer sous deux noms différents. | « La première demande reçoit HTTP 201. La deuxième reçoit HTTP 409 car le stock a changé. Les captures montrent également le résultat de deux appels envoyés en parallèle. » |
| 2:00–2:45 | Dans le registre, modifier la réservation en « Empruntée », puis « Rendue ». Revenir au catalogue. Supprimer ensuite la ligne rendue. | « Un retrait laisse l’exemplaire indisponible. Le retour le libère. Je supprime ensuite la ligne d’historique. » |
| 2:45–3:45 | Afficher `docker compose ps` et le schéma du README. | « Le navigateur contacte Nginx. Nginx transmet `/api/` à Flask. Flask accède à MySQL avec le nom de service `db` sur le réseau Compose. » |
| 3:45–5:00 | Montrer les trois captures de persistance ou refaire le test sur `folio-soutenance`. | « Après `down`, le volume existe toujours. Après `down -v` sur l’instance de démonstration, le volume est supprimé et MySQL rejoue le script d’initialisation sur un volume neuf. » |

## Questions possibles

**Comment évitez-vous une double réservation ?**  
« Le backend ouvre une transaction et verrouille la ligne du livre avec `SELECT … FOR UPDATE`. La première demande peut prendre le dernier exemplaire et valider sa transaction. La suivante reprend après la libération du verrou et calcule la disponibilité à nouveau. »

**Pourquoi un code 409 ?**  
« La requête est valide, mais elle entre en conflit avec l’état actuel du stock. Le code 201 signifie qu’une nouvelle réservation a été créée. »

**Pourquoi Flask utilise-t-il `DB_HOST=db` ?**  
« Docker résout `db` vers le conteneur MySQL sur le réseau de Compose. Dans le backend, `localhost` désigne le conteneur Flask lui-même. »

**Quelle différence entre un Dockerfile et Compose ?**  
« Un Dockerfile explique comment construire une image. Compose décrit comment lancer les trois services ensemble, leurs paramètres, le réseau et la persistance. »

**D’où vient la disponibilité affichée ?**  
« Je pars du nombre d’exemplaires du livre et je soustrais les réservations en attente de retrait et les emprunts en cours. Le retour ou l’annulation libère un exemplaire. »
