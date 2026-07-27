+++
title = "Moving with my Home Server"
date = "2026-07-27"
description =  "An adventure in static routing and PCIe passthrough shenanigans."
render_toc = true
+++

## Introduction



There are a lot of things that go into moving out: changing your address, wondering which box you put your phone charger in, realizing you actually need to buy a plunger, and, for me, re-configuring your home server and its virtual machines to be on a new network.

The question of how I would move over my homelab to a new network schema has rattled around in my brain now and then over the last 6 years I've been self-hosting and homelabbing, but it's always been dismissed with a real "not right now" attitude. However, recently moving into my own apartment has taken this from "someday" to "right now" quite suddenly.

In this article, I'd like to chronicle what went into moving my homelab and the considerations you should make when moving computer hardware, especially if it houses your virtual machines and/or services you rely on.

## The move

### Research

While I was looking into apartments, I was considering two things about how my homelab would work in the space for the vision that I had: networking and space. Thankfully, networking was pretty simple: since I had the space and my homelab has historically been pretty quiet (able to fit under my desk at home while I was working), the homelab will just go by the router in the living room. This space also works because it doesn't sit where any natural light would land, which could possibly overheat any computers.

### Planning

Once I had the space figured out, I started triaging my services to determine how best to handle their move. I grouped my services into groups: essential, preferred, and convenient. An example of a service I cannot live without would be my password manager, Vaultwarden. Something I would prefer to have online is Searxng, a privacy-first metasearch engine that surfaces results from multiple search engines. Nifty, but not required. Lastly, in the "convenient" category, an example would be AudioBookShelf, allowing me to stream my audiobooks like a self-run Audible platform. This was prioritized lowest, not only because it was media, but also because I could simply download the books on my phone ahead of time, syncing my progress when the server was online again. This triage process was needed as I took my most important services, backed up their data, and recreated them on a virtual private server. Most applications, especially when deployed as containers, really do not require much compute power to be able to run successfully, and narrowing down which applications you truly cannot live without allows you to rent a cheaper VPS. Additionally, VPS providers like Vultr or DigitalOcean often charge by the hour, or even by the second, making this a particularly attractive option if you only anticipate your homelab being offline for a few days.

After my essential services were successfully reachable on a VPS, I was able to power down and start storing all my equipment. Over the last half-decade of homelabbing and self-hosting, I've collected a lot of hardware, but recently I scaled down to 1 mini-PC due to life events that shifted my focus away from homelabbing. The two most concerning items I had to pack were graphics cards and hard drives, as they're both ludicrously expensive (both have gone up 50-300% in price since I got them) and pretty large. For my hard drives, I was fortunate to have kept the shipping packaging from where I ordered them (shout-out ServerPartsDeals, no sponsorship, don't worry), so I used those foam inserts. For a GPU, I would also usually suggest the manufacturer's box if the seller included it, but if not, I've found that placing it in an antistatic bag and wrapping it in a bath towel will also work. All in all, it seems that everything made it in one piece.

### Networking

But what about the virtual machines? This takes me back to my original idle worries from before I planned to move. My old network was on an interesting IP scheme: 192.168.86.0/24. This was great because it was unique and did not cause IP address overlap when using a VPN. Still, it also meant that all my servers were statically mapped to that address space, which was unavailable for me to mirror when setting up my Spectrum router. Yup, if you're using the default Spectrum router, your only option for an internal IP address scheme is 192.168.1.0/24. Thankfully, I only needed to adjust the IP addresses for 3 computers: my Proxmox host, my main Docker virtual machine, and a Windows Server virtual machine.

The Proxmox host would typically be very simple: plug in a display and keyboard, change the network interface settings, apply, and reboot. Unfortunately, all of my virtual machines were set to automatically start when the host turned on, as we had been dealing with power issues for a bit before I moved out. This would not normally be a problem, but my main Docker host VM had the computer's integrated GPU passed through to it for Jellyfin video transcoding. This meant that when I plugged my server into a monitor, I only got a black screen.

<img src="/images/mwmhs/black_screen.JPG" alt="Setting static IP in KDE Plasma" style="max-width: 100%; height: auto;">

This is all I saw when I plugged my server into a monitor.

To get around this, my idea was simple. Since the 192.168.86.0/24 network no longer existed as a routed network, I could no longer rely on connecting both computers to the same network for the router to tell them how to talk to each other. I connected both machines to an unmanaged switch and manually set my computer's IP address to an address in the 192.168.86.X subnet. 

<img src="/images/mwmhs/static_laptop_IP.png" alt="Setting static IP in KDE Plasma" style="max-width: 100%; height: auto;">
    
Setting a static IP address on my laptop.

I then typed in the web address for my Proxmox server and was finally able to see its familiar web interface. Using the web console, I edited the IP address in the following files:

- `/etc/network/interfaces`

```ini
iface vmbr0 inet static
    address 192.168.1.201/24 # Changed from 192.168.86.201/24
    gateway 192.168.1.1 # Changed from 192.168.86.1/24
```

- `/etc/hosts`

```
127.0.0.1 localhost.localdomain localhost
192.168.1.201 smidge.local smidge # Changed from 192.168.86.201, and yes, my server is named Smidge
```

- `/etc/resolv.conf`

```ini
nameserver 192.168.1.1 # Changed from 192.168.86.1
```

If you'd like to do this via commands instead of editing the files manually, then you can target the files with the following commands:

```bash
export OLD_IP=192.168.86.201 # Or change to whatever your server's old IP address was
export OLD_GW=192.168.86.1 # Change to match your router's old IP address
export OLD_DNS=192.168.86.1 # Change to match your old DNS server
export NEW_IP=192.168.1.201 # Change to your server's new address
export NEW_GW=192.168.1.1 # Change to match your router's new IP address
export NEW_DNS=192.168.1.1 # Change to new DNS server

sed -i "s/$OLD_IP/$NEW_IP/g" /etc/network/interfaces /etc/hosts # For your host's IP address
sed -i "s/$OLD_GW/$NEW_GW/g" /etc/network/interfaces # For your router
sed -i "s/$OLD_DNS/$NEW_DNS/g" /etc/resolv.conf # For your DNS server(s)
```

After this, I rebooted the host and plugged it into my Spectrum router so it could reach my corporate-mandated 192.168.1.0/24 network.

For my Fedora Server virtual machine, I did a similar process with the `.connection` file in `/etc/NetworkManager/system-connections`:

```bash
export OLD_IP=192.168.86.202 # Or change to whatever your server's old IP address was
export OLD_GW=192.168.86.1 # Change to match your router's old IP address
export OLD_DNS=192.168.86.1 # Change to match your old DNS server
export NEW_IP=192.168.1.202 # Change to your server's new address
export NEW_GW=192.168.1.1 # Change to match your router's new IP address
export NEW_DNS=192.168.1.1 # Change to new DNS server

sudo sed -i "s/$OLD_IP/$NEW_IP/g" /etc/NetworkManager/system-connections/* # For your host's IP address
sudo sed -i "s/$OLD_GW/$NEW_GW/g" /etc/NetworkManager/system-connections/* # For your router
sudo sed -i "s/$OLD_DNS/$NEW_DNS/g" /etc/NetworkManager/system-connections/* # For your DNS server(s)

sudo nmcli connection reload
sudo nmcli connection up "ens18" # Change to match your interface name. You can find it by running "nmcli connection show --active | grep ethernet"
```

After this, I rebooted the virtual machine, updated my DNS records, and was back up and running.

## Advice

With the move behind me, here is the advice I'd offer to you if you're moving your homelab:

### Before the move:

- Plan where your homelab will live in your new place.

- Temporarily migrate all essential services to a VPS.

- Migrate all frequently used services to one host if you're currently using multiple.

- Disable autostart on any virtual machines that utilize hardware passthrough.

- Consider networking needs and ISP options.

### During the move:

- Use the original or shipping packaging for things like graphics cards or hard drives.

- Group together similar things for finding them later (storage drives, power adapters, network cables, etc).

### After the move:

- Plug in your single host to get it up and running.

- If you cannot replicate the network scheme, change the static IP addresses for your virtual machines and server.

- Confirm all your services are reachable.

- Redistribute your virtual machines if needed.

- Migrate applications back from VPS if applicable.

Thank you for reading!

## Resources:

- [How to Set the Static IP Address using CLI in Fedora](https://www.systutorials.com/how-to-set-the-static-ip-address-using-cli-in-fedoracentos-linux/)

- [How to Change Static IP Address in Proxmox](https://forum.proxmox.com/threads/proxmox-change-ip-address.145254/)
