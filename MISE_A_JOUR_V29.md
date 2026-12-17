# Mise à jour V29 : PDF complet par domaine (CISSP 12.7)

Dans l'onglet **Révision CISSP**, chaque domaine a un bouton **📄 PDF du domaine** (à côté de « Lire tout le domaine »).

Le PDF contient, dans la langue du site (FR ou EN) :

- une page de garde (domaine, liste des chapitres, date, version) ;
- un **sommaire avec les numéros de page** ;
- la fiche **Résumé Last Mile** du domaine, puis chaque **chapitre** du Study Guide : Résumé, Préparer l'examen, À mémoriser, Livre : Summary, Livre : Study Essentials ;
- une numérotation continue des sections (2, 2.1, 2.1.3…) ;
- en-tête (domaine) et pied de page (date, **Page x / y**) sur chaque page ; chaque chapitre commence sur une nouvelle page.

Sur le site, le PDF est téléchargé directement. Dans l'appli Android (12.7 et suivantes), il est enregistré dans **Téléchargements/CISSP** puis ouvert avec le lecteur PDF du téléphone.

Le texte du livre (Summary / Study Essentials) n'apparaît que si on est connecté ou si la copie hors ligne est téléchargée, comme dans l'appli.

Technique : mise en page faite par pdfmake 0.2.23 (licence MIT), dans `js/vendor/`, chargé seulement au premier export (embarqué dans l'APK et en cache hors ligne). Code : `js/pdf-export.js` + `domainPdf()` dans `js/app.js`. Appli : pont `AndroidTTS.savePdf(base64, nom)`.
