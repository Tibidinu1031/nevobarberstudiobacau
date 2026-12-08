# Programări Nevo

Frontendul se publică pe GitHub Pages din rădăcina proiectului. Pentru calendarul public rulează server.py cu Python 3.9+ pe un serviciu HTTPS cu disc persistent. Configurează BOOKING_HOST=0.0.0.0, PORT pentru portul intern, BOOKING_DB pentru calea privată a bazei SQLite și BOOKING_ORIGINS pentru originea exactă a site-ului (de exemplu https://utilizator.github.io). Setează atributul content al etichetei meta booking-api din index.html la adresa HTTPS a API-ului, fără slash final.

Pentru preview local, pornește site-ul pe portul 8173 și rulează python booking-api/server.py. Baza implicită se află în folderul .nevo-bookings al utilizatorului. Nu publica baza în repository. Pentru a consulta cererile pe server, rulează python booking-api/server.py --agenda cu aceeași configurație BOOKING_DB.

Calendarul rezervă intervalul în agenda site-ului pentru un singur scaun. Verifică și agenda MERO înainte de a confirma telefonic. Cele două agende sunt independente.
