# Create an nftables table in the inet family
nft_create_table() {
    local name="$1"

    nft add table inet "$name"
}

# Create a set within a table for storing IPv4 addresses
nft_create_ipv4_set() {
    local table="$1"
    local name="$2"

    nft add set inet "$table" "$name" '{ type ipv4_addr; flags interval; auto-merge; }'
}

# Create a set within a table for storing IPv6 addresses
nft_create_ipv6_set() {
    local table="$1"
    local name="$2"

    nft add set inet "$table" "$name" '{ type ipv6_addr; flags interval; auto-merge; }'
}

nft_create_ifname_set() {
    local table="$1"
    local name="$2"

    nft add set inet "$table" "$name" '{ type ifname; flags interval; }'
}

# Add one or more elements to a set
nft_add_set_elements() {
    local table="$1"
    local set="$2"
    local elements="$3"

    nft add element inet "$table" "$set" "{ $elements }"
}

#######################################
# Split comma/space separated IP elements by address family and add them to the
# matching IPv4 and/or IPv6 set.
# Arguments:
#   table: nftables table name
#   set4: IPv4 set name
#   set6: IPv6 set name (mandatory when IPv6 elements are present)
#   elements: comma and/or whitespace separated addresses or CIDRs
#######################################
nft_add_elements_by_family() {
    local table="$1"
    local set4="$2"
    local set6="$3"
    local elements="$4"

    local ip v4="" v6=""

    for ip in $(printf '%s' "$elements" | tr ',' ' '); do
        [ -z "$ip" ] && continue

        if is_ipv4 "$ip" || is_ipv4_cidr "$ip"; then
            v4="${v4:+$v4,}$ip"
        elif is_ipv6 "$ip" || is_ipv6_cidr "$ip"; then
            if [ -z "$set6" ]; then
                log "IPv6 set is not provided, skipping $ip" "warn"
                continue
            fi
            v6="${v6:+$v6,}$ip"
        else
            log "'$ip' is not an IP address or CIDR" "debug"
        fi
    done

    if [ -n "$v4" ] && [ -n "$set4" ]; then
        nft_add_set_elements "$table" "$set4" "$v4"
    fi

    if [ -n "$v6" ]; then
        nft_add_set_elements "$table" "$set6" "$v6"
    fi
}

#######################################
# Add elements from a plain-text file to nft sets in chunks, splitting them by
# address family.
# Arguments:
#   filepath: path to a newline separated list of addresses/CIDRs
#   nft_table_name: nftables table
#   nft_set4_name: IPv4 set name
#   chunk_size: elements per nft invocation (default 5000)
#   nft_set6_name: IPv6 set name (mandatory when IPv6 support is enabled)
#######################################
nft_add_set_elements_from_file_chunked() {
    local filepath="$1"
    local nft_table_name="$2"
    local nft_set4_name="$3"
    local chunk_size="${4:-5000}"
    local nft_set6_name="$5"

    local array4 array6 count4 count6 line
    array4=""
    array6=""
    count4=0
    count6=0

    while IFS= read -r line; do
        line=$(echo "$line" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')

        [ -z "$line" ] && continue

        if is_ipv4 "$line" || is_ipv4_cidr "$line"; then
            if [ -z "$nft_set4_name" ]; then
                log "IPv4 set is not provided, skipping $line" "warn"
                continue
            fi

            array4="${array4:+$array4,}$line"
            count4=$((count4 + 1))

            if [ "$count4" -eq "$chunk_size" ]; then
                log "Adding $count4 elements to nft set $nft_set4_name" "debug"
                nft_add_set_elements "$nft_table_name" "$nft_set4_name" "$array4"
                array4=""
                count4=0
            fi
        elif is_ipv6 "$line" || is_ipv6_cidr "$line"; then
            if [ -z "$nft_set6_name" ]; then
                log "IPv6 set is not provided, skipping $line" "warn"
                continue
            fi

            array6="${array6:+$array6,}$line"
            count6=$((count6 + 1))

            if [ "$count6" -eq "$chunk_size" ]; then
                log "Adding $count6 elements to nft set $nft_set6_name" "debug"
                nft_add_set_elements "$nft_table_name" "$nft_set6_name" "$array6"
                array6=""
                count6=0
            fi
        else
            log "'$line' is not an IP address or CIDR" "debug"
        fi
    done < "$filepath"

    if [ -n "$array4" ] && [ -n "$nft_set4_name" ]; then
        log "Adding $count4 elements to nft set $nft_set4_name" "debug"
        nft_add_set_elements "$nft_table_name" "$nft_set4_name" "$array4"
    fi

    if [ -n "$array6" ]; then
        log "Adding $count6 elements to nft set $nft_set6_name" "debug"
        nft_add_set_elements "$nft_table_name" "$nft_set6_name" "$array6"
    fi
}
